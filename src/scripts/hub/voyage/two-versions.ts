// Picks and mounts the scene of a theme that has two: v1, drawn on canvases, and v2, the GPU scene of
// wide screens. The window, html[data-hub-v1] and the motion setting decide; a background component calls
// this once and the theme switch talks to it through window.__bind<Name>. data-hub-v1 holds what the reader
// chose, and the themes whose live scene could not run on this page. A theme may have v2 alone; its still
// picture then stands wherever v1 would.

import { emit, on } from "../world/bus";
import type { BindOptions, HubSceneHandle, HubThemeKey } from "../world/types";
import { CANAL_QUERY } from "./journey-core";

export interface SceneModule {
  mount(root: HTMLElement, options?: BindOptions): HubSceneHandle | null;
}

export interface VersionedScene {
  key: HubThemeKey;
  /** Element id of the theme's display wrapper. */
  container: string;
  /** window.__bind<name>, __<name, first letter small>Cleanup, Initialized and Preload. */
  name: string;
  /** Left out by a theme with only the live scene; html[data-hub-v1] says nothing about it. */
  drawn?(): Promise<SceneModule>;
  live(): Promise<SceneModule>;
  /** True where a picture in the style sheet stands in for the live scene, so still readers load no scene code. */
  poster: boolean;
}

type Kind = "drawn" | "live" | "poster";
type Live = { root: HTMLElement; kind: Kind; handle: HubSceneHandle | null };

/** A hidden tab paints nothing; a live scene waits this long for the page at most. */
const PAINT_WAIT_MS = 1500;

/** The page and its still picture come first: once the graphics process is busy opening a scene, nothing else reaches the screen. */
function painted(): Promise<void> {
  if (performance.getEntriesByType("paint").length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      watch.disconnect();
      clearTimeout(timer);
      resolve();
    };
    const watch = new PerformanceObserver(done);
    const timer = setTimeout(done, PAINT_WAIT_MS);
    watch.observe({ type: "paint", buffered: true });
  });
}

export function bindScene(scene: VersionedScene): void {
  const win = window as unknown as Record<string, unknown>;
  const html = document.documentElement;
  const small = scene.name[0].toLowerCase() + scene.name.slice(1);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = matchMedia(CANAL_QUERY);
  const promises: Partial<Record<Kind, Promise<SceneModule>>> = {};
  let live: Live | null = null;
  /** Set when the live scene of a theme without a drawn one could not run on this page. */
  let failed = false;
  let pending: { root: HTMLElement; kind: Kind } | null = null;

  const keepsV1 = () => (html.dataset.hubV1 ?? "").split(" ").includes(scene.key);
  const isStill = () => reduce.matches || html.dataset.hubMotion === "still";
  const wanted = (v1 = keepsV1()): Kind => {
    if (!scene.drawn) return failed || isStill() || !desktop.matches ? "poster" : "live";
    if (v1 || !desktop.matches) return "drawn";
    return scene.poster && isStill() ? "poster" : "live";
  };

  // One cached dynamic import per scene; a failed import is forgotten so the next bind or preload retries.
  const load = (kind: Exclude<Kind, "poster">) =>
    (promises[kind] ??= (kind === "drawn" && scene.drawn ? scene.drawn() : Promise.all([scene.live(), painted()]).then(([module]) => module)).catch((error: unknown) => {
      delete promises[kind];
      throw error;
    }));

  const rebind = () => bind({ softReturn: true });

  const cleanup = () => {
    pending = null;
    live?.handle?.destroy();
    live = null;
    win[`__${small}Initialized`] = false;
  };

  /** The live scene cannot run here: the page keeps the drawn one, or the still picture, until it loads anew or the reader asks for v2 again. */
  const giveUp = () => {
    pending = null;
    live = null;
    if (scene.drawn) html.dataset.hubV1 = [html.dataset.hubV1, scene.key].filter(Boolean).join(" ");
    else failed = true;
    // A scene that fails is still on its way out when it says so.
    queueMicrotask(rebind);
  };

  const bind = (options?: BindOptions) => {
    const wrapper = document.getElementById(scene.container);
    const root = wrapper?.querySelector<HTMLElement>("[data-hub-sky]");
    if (!wrapper || !root || getComputedStyle(wrapper).display === "none") {
      cleanup();
      return;
    }
    const kind = wanted();
    // Pausing in the middle of the page freezes the frame on screen; a poster would show another place.
    const keeps = scene.drawn ? kind !== "drawn" && !(scene.poster && reduce.matches) : kind === "live";
    if (live?.kind === "live" && live.root === root && keeps) {
      if (isStill()) live.handle?.stop();
      else live.handle?.start();
      emit("hub:scene", { key: scene.key, status: isStill() ? "still" : "ready" });
      return;
    }
    if ([live, pending].some((entry) => entry?.root === root && entry.kind === kind)) return;
    cleanup();
    delete root.dataset.sceneFailed;
    if (kind === "poster") {
      live = { root, kind, handle: null };
      win[`__${small}Initialized`] = true;
      emit("hub:scene", { key: scene.key, status: "still" });
      return;
    }
    const mine = (pending = { root, kind });
    load(kind)
      .then(({ mount }) => {
        if (pending !== mine) return;
        const handle = mount(root, options);
        if (!handle) throw new Error(`${scene.key}: the page has no place for its ${kind} scene`);
        pending = null;
        live = { root, kind, handle };
        if (kind !== "live" || !isStill()) return;
        handle.stop();
        emit("hub:scene", { key: scene.key, status: "still" });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (pending !== mine) return;
        if (kind === "live") return giveUp();
        pending = null;
        root.dataset.sceneFailed = "";
      });
  };

  win[`__bind${scene.name}`] = bind;
  win[`__${small}Cleanup`] = cleanup;
  win[`__${small}Preload`] = async (v1?: boolean) => {
    const kind = wanted(v1);
    return kind === "poster" ? undefined : load(kind);
  };
  bind({ softReturn: win.__hubSoftArrival === true });

  // The window and the reader decide between the two scenes; the motion setting picks how the live one stands.
  desktop.addEventListener("change", rebind);
  on("hub:motion", rebind);
  reduce.addEventListener("change", rebind);
  on("hub:scene", ({ key, status }) => {
    if (key === scene.key && status === "failed" && live?.kind === "live") giveUp();
  });
}
