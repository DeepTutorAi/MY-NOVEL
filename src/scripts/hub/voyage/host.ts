// The life of a GPU scene on the page, shared by every voyage scene: its canvas and size, the frame
// loop with the quality governor, the first appearance, pausing, and one way to fail. A scene brings
// a picture (what to draw) and its own input; the still picture behind the canvas is the scene's
// fallback, so failing means taking the canvas away.

import { bus } from "../world/bus";
import type { HubSceneHandle, HubThemeKey } from "../world/types";
import { createGpu, type Gpu } from "./gl-core";
import { createFrameGovernor, DUE, LAST_LIVE, percentile, QUALITY_STEPS, type QualityStep } from "./governor-core";

const DPR_CAP = 1.5;
/** Scene pixels at most, so a 4K screen costs about as much as a 1440p one. */
const MAX_PIXELS = 2.6e6;
/** Time given to the first frame after a break. A frame without time is for a scene that starts or stands still. */
const RESUME_S = 1 / 60;
/** The scene shows itself after this long even if its speed is still unsettled. */
const REVEAL_MS = 1800;
const RESIZE_SETTLE_MS = 160;

export type FailReason = "no-webgl2" | "plates" | "shader" | "context-lost" | "slow" | "draw";

/** Thrown by a scene's build step to say which part of it failed. */
export class StageError extends Error {
  constructor(
    readonly reason: FailReason,
    cause: unknown,
  ) {
    super(cause instanceof Error ? cause.message : String(cause), { cause });
  }
}

export interface VoyageStats {
  tier: string;
  scale: number;
  intervalP50: number;
  intervalP95: number;
  /** Main-thread time of the scene per second of wall time, in ms. */
  busyMsPerS: number;
  gpuBytes: number;
}

export interface StagePicture {
  /** The canvas has this many device px now, drawn at this quality. */
  resize(width: number, height: number, quality: QualityStep): void;
  /** Draws one frame, `dt` seconds after the last; false while there is nothing to draw yet. */
  draw(dt: number): boolean;
  /** GPU time of a recent frame in ms, once per measurement; null when there is nothing new. */
  gpuMs(): number | null;
  dispose(): void;
}

export interface StageSpec {
  key: HubThemeKey;
  /** window flag that says this theme's scene is running. */
  flag: string;
  /** Where this browser keeps the quality step it settled on, so the next page of the session starts there. */
  stepKey: string;
  /** Makes everything the picture needs. Failures are StageErrors. */
  build(gpu: Gpu, signal: AbortSignal): Promise<StagePicture>;
  /** CSS size of the canvas; the sky root's own size when left out. */
  frame?(): { w: number; h: number };
  /** Canvas pixels per CSS pixel for a canvas of this CSS size; the usual cap when left out. */
  ratio?(w: number, h: number): number;
  /** The page may have a new layout. */
  layout(): void;
  /** Enough time between two frames while nothing much moves, in ms; 0 for the full pace. */
  restMs?(): number;
  /** The scene stands still from now on. */
  rest?(): void;
  /** A scene that scrolls with the page keeps drawing while it stands still, whenever the page moves. */
  followsPage?: boolean;
  dispose?(): void;
}

export interface StageHost {
  readonly canvas: HTMLCanvasElement;
  /** For listeners: passive, and gone with the scene. */
  readonly listen: { signal: AbortSignal; passive: true };
  /** Called when the scene ends. */
  onEnd(...offs: (() => void)[]): void;
  readonly modalOpen: boolean;
  /** Reduced motion or the reader's pause: time does not pass, and nothing may begin that needs it. */
  readonly still: boolean;
  quality(): QualityStep;
  /** One frame soon, for a scene that stands still; a running one draws anyway. */
  redraw(): void;
  open(spec: StageSpec): HubSceneHandle;
}

export function createStageHost(root: HTMLElement): StageHost {
  const globals = window as unknown as Record<string, unknown>;
  const html = document.documentElement;
  const statsOn = new URLSearchParams(location.search).get("hubstats") === "1";
  const canvas = document.createElement("canvas");
  canvas.dataset.voyage = "";

  const abort = new AbortController();
  const offs: (() => void)[] = [];
  let governor = createFrameGovernor();
  let modalOpen = false;
  let still = false;
  let redrawStill = () => {};
  const quality = () => QUALITY_STEPS[governor.step];

  const open = (spec: StageSpec): HubSceneHandle => {
    let dead = false;
    let gpu: Gpu | null = null;
    let picture: StagePicture | null = null;
    let raf = 0;
    let lastTick = 0;
    let shown = false;
    let firstAt = 0;
    let sizeTimer = 0;
    let begun = false;
    let resting = false;
    const intervals: number[] = [];
    let busyMs = 0;
    let busySince = 0;

    governor = createFrameGovernor(savedStep());

    function savedStep(): number {
      try {
        const step = Number(sessionStorage.getItem(spec.stepKey) ?? 0);
        return Number.isInteger(step) && step >= 0 && step <= LAST_LIVE ? step : 0;
      } catch {
        // Storage is blocked: the scene measures again on every page.
        return 0;
      }
    }
    const saveStep = () => {
      try {
        sessionStorage.setItem(spec.stepKey, String(Math.min(governor.step, LAST_LIVE)));
      } catch {
        // Storage is blocked; see savedStep.
      }
    };

    const size = () => {
      sizeTimer = 0;
      if (dead || !picture) return;
      const { w, h } = spec.frame?.() ?? { w: root.clientWidth, h: root.clientHeight };
      if (w <= 0 || h <= 0) return;
      const ratio = spec.ratio?.(w, h) ?? Math.min(devicePixelRatio || 1, DPR_CAP, Math.sqrt(MAX_PIXELS / (w * h)));
      const width = Math.round(w * ratio);
      const height = Math.round(h * ratio);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      picture.resize(width, height, quality());
      governor.settle();
      if (raf !== 0) return;
      // The new size has emptied the canvas.
      if (shown) drawNow(firstStep());
      else redraw();
    };

    /** The still picture covers the first frames; the scene appears once its speed is known. */
    const reveal = (stamp: number) => {
      if (firstAt === 0) firstAt = stamp;
      if (!governor.settled && stamp - firstAt < REVEAL_MS) return;
      shown = true;
      canvas.dataset.shown = "";
      bus.emit("hub:scene", { key: spec.key, status: "ready" });
    };

    /** Time for a frame that has no frame before it. */
    const firstStep = () => (still || !begun ? 0 : RESUME_S);

    const drawNow = (dt: number): boolean | null => {
      try {
        const drawn = picture?.draw(dt) ?? false;
        begun ||= drawn;
        return drawn;
      } catch (error) {
        fail("draw", error);
        return null;
      }
    };

    const tick = (stamp: number) => {
      raf = requestAnimationFrame(tick);
      const interval = lastTick > 0 ? stamp - lastTick : 0;
      const { budget } = quality();
      const rest = governor.settled && shown ? (spec.restMs?.() ?? 0) : 0;
      if (lastTick > 0 && interval < Math.max(budget, rest) * DUE) return;
      if (html.dataset.hubSwitch !== undefined && shown) {
        lastTick = 0;
        return;
      }
      lastTick = stamp;
      const start = performance.now();
      const drawn = drawNow(interval > 0 ? Math.min(0.1, interval / 1000) : firstStep());
      if (drawn === null) return;
      if (!shown && drawn) reveal(stamp);
      if (statsOn) record(interval, performance.now() - start, stamp);
      const gpuMs = picture?.gpuMs() ?? null;
      // A frame that was held back on purpose says nothing about speed.
      const paced = rest > budget || resting;
      resting = rest > budget;
      if ((!paced && governor.sample(interval)) || (gpuMs !== null && governor.gauge(gpuMs))) {
        saveStep();
        if (quality().tier === "poster") fail("slow");
        else size();
      }
    };

    const record = (interval: number, spent: number, stamp: number) => {
      if (interval > 0) intervals.push(interval);
      if (intervals.length > 600) intervals.shift();
      busyMs += spent;
      if (busySince === 0) busySince = stamp;
      if (stamp - busySince < 2000) return;
      globals.__hubVoyageStats = {
        tier: quality().tier,
        scale: quality().scale,
        intervalP50: percentile(intervals, 0.5),
        intervalP95: percentile(intervals, 0.95),
        busyMsPerS: (busyMs * 1000) / (stamp - busySince),
        gpuBytes: gpu?.bytes ?? 0,
      } satisfies VoyageStats;
      busyMs = 0;
      busySince = stamp;
    };

    const run = () => {
      const go = !dead && !still && picture !== null && !modalOpen && !document.hidden;
      if (go && raf === 0) {
        lastTick = 0;
        governor.settle();
        raf = requestAnimationFrame(tick);
      } else if (!go && raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    /** One frame of a scene that stands still but scrolls with the page; none behind an open dialog. */
    let pendingStill = 0;
    const redraw = () => {
      if (dead || !spec.followsPage || !picture || raf !== 0 || pendingStill !== 0 || document.hidden || (modalOpen && shown)) return;
      pendingStill = requestAnimationFrame(() => {
        pendingStill = 0;
        if (dead || raf !== 0) return;
        if (!drawNow(firstStep()) || shown) return;
        shown = true;
        canvas.dataset.shown = "";
      });
    };

    redrawStill = redraw;

    const teardown = () => {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pendingStill);
      clearTimeout(sizeTimer);
      abort.abort();
      for (const off of offs) off();
      observer.disconnect();
      spec.dispose?.();
      if (picture) picture.dispose();
      else gpu?.dispose();
      canvas.remove();
      delete globals.__hubVoyageStats;
      globals[spec.flag] = false;
    };

    function fail(reason: FailReason, error?: unknown): void {
      if (dead) return;
      if (error) console.error(error);
      teardown();
      root.dataset.sceneFailed = reason;
      bus.emit("hub:scene", { key: spec.key, status: "failed" });
    }

    /** A running scene goes on; one that stands still shows once what it missed. */
    const goOn = () => {
      run();
      redraw();
    };
    document.addEventListener("visibilitychange", goOn, host.listen);
    if (spec.followsPage) addEventListener("scroll", redraw, host.listen);
    offs.push(
      bus.on("hub:layout", () => {
        spec.layout();
        redraw();
      }),
      bus.on("hub:modal", ({ open: isOpen, kind }) => {
        if (kind === "picker") return;
        modalOpen = isOpen;
        goOn();
      }),
    );
    const modal = bus.last("hub:modal");
    modalOpen = modal?.open === true && modal.kind !== "picker";
    const observer = new ResizeObserver(() => {
      spec.layout();
      if (!sizeTimer) sizeTimer = window.setTimeout(size, picture ? RESIZE_SETTLE_MS : 0);
    });
    observer.observe(root);
    observer.observe(document.body);
    canvas.addEventListener(
      "webglcontextlost",
      (event) => {
        event.preventDefault();
        fail("context-lost");
      },
      { signal: abort.signal },
    );

    const start = async () => {
      // Whoever mounts the scene has its handle before anything can fail.
      await null;
      if (dead) return;
      gpu = createGpu(canvas);
      if (!gpu) return fail("no-webgl2");
      let made: StagePicture;
      try {
        made = await spec.build(gpu, abort.signal);
      } catch (error) {
        return dead ? undefined : fail(error instanceof StageError ? error.reason : "shader", error);
      }
      if (dead) return made.dispose();
      picture = made;
      size();
      run();
    };
    void start();
    globals[spec.flag] = true;

    return {
      start() {
        still = false;
        run();
      },
      /** Freezes the frame on screen: the canvas keeps its last picture. */
      stop() {
        still = true;
        spec.rest?.();
        run();
        redraw();
      },
      destroy: teardown,
      // The still picture is an image; there is no frame to redraw.
      redrawStill() {},
    };
  };

  const host: StageHost = {
    canvas,
    listen: { signal: abort.signal, passive: true },
    onEnd: (...list) => offs.push(...list),
    get modalOpen() {
      return modalOpen;
    },
    get still() {
      return still;
    },
    quality,
    redraw: () => redrawStill(),
    open,
  };
  return host;
}
