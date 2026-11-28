// What every Hizumi act scene shares: the context the adapter hands it, a canvas on the shared
// scene runtime, a hold-to-act button, the palette and fonts, and sound requests (the audio module
// plays them when the reader turned sound on).
import { createScene, type SceneFrame, type SceneHandle } from "../../_shared/scene-runtime";
import type { SfxName } from "../scene-events";

export { SFX_EVENT, type SfxName } from "../scene-events";

export interface ActSceneContext {
  stage: HTMLElement;
  controls: HTMLElement;
  prompt: HTMLElement | null;
  /** Tell the runner the scene reached its end. */
  complete(): void;
  sfx(name: SfxName): void;
}

export interface ActSceneHandle {
  pause(): void;
  dispose(): void;
}

export interface ActSceneModule {
  play(ctx: ActSceneContext): ActSceneHandle;
  /** Reduced motion: one composed frame; returns its cleanup. */
  still(ctx: ActSceneContext): () => void;
}

export const COLOR = {
  night: "#05070c",
  steel: "#121a26",
  steelLight: "#263247",
  ink: "#e6ecf2",
  dim: "#9aa6b6",
  violet: "#a99bff",
  glass: "#a9bccb",
  amber: "#f0b464",
  sand: "#ddd6c4",
  sea: "#0d1a2a",
};

export const FONT_SIGN = "'Bai Jamjuree', 'IBM Plex Sans Thai Looped', system-ui, sans-serif";
export const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace";

export interface StageCanvas {
  canvas: HTMLCanvasElement;
  scene: SceneHandle;
}

/** A canvas filling the stage, driven by the shared runtime (DPR cap, resize, visibility pause). */
export function stageCanvas(
  stage: HTMLElement,
  render: (ctx: CanvasRenderingContext2D, frame: Readonly<SceneFrame>) => void,
  onPointer?: (frame: { x: number; y: number; down: boolean }) => void,
): StageCanvas {
  const canvas = document.createElement("canvas");
  stage.append(canvas);
  const scene = createScene({
    canvas,
    container: stage,
    dprCap: 2,
    resize: () => {},
    render,
    onPointer: onPointer ? (pointer) => onPointer({ x: pointer.x, y: pointer.y, down: pointer.down }) : undefined,
  });
  return { canvas, scene };
}

/** Draws one frame into a canvas filling the stage (still mode). */
export function stillCanvas(stage: HTMLElement, draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void): () => void {
  const canvas = document.createElement("canvas");
  stage.append(canvas);
  const paint = () => {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx || width === 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, width, height);
  };
  paint();
  window.addEventListener("resize", paint);
  return () => {
    window.removeEventListener("resize", paint);
    canvas.remove();
  };
}

export interface HoldButton {
  el: HTMLButtonElement;
  held(): boolean;
  /** Seconds since the reader last pressed it, for auto-play fallbacks. */
  idleFor(now: number): number;
}

/** A button that acts while it is held: pointer, Space or Enter. */
export function holdButton(controls: HTMLElement, label: string): HoldButton {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "hz-btn hz-hold";
  el.textContent = label;
  controls.append(el);
  let down = false;
  let last = performance.now();
  const press = () => {
    down = true;
    last = performance.now();
    el.setAttribute("data-holding", "");
  };
  const release = () => {
    down = false;
    last = performance.now();
    el.removeAttribute("data-holding");
  };
  el.addEventListener("pointerdown", (event) => {
    el.setPointerCapture(event.pointerId);
    press();
  });
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("keydown", (event) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault();
      press();
    }
  });
  el.addEventListener("keyup", (event) => {
    if (event.key === " " || event.key === "Enter") release();
  });
  el.addEventListener("blur", release);
  return {
    el,
    held: () => down,
    idleFor: (now) => (down ? 0 : (now - last) / 1000),
  };
}

/** A plain button in the controls slot. */
export function pressButton(controls: HTMLElement, label: string, onPress: () => void): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "hz-btn";
  el.textContent = label;
  el.addEventListener("click", onPress);
  controls.append(el);
  return el;
}

/** The centre of the drawing area: above the text card at the bottom. */
export function stageCentre(width: number, height: number): { cx: number; cy: number; room: number } {
  const room = Math.min(width * 0.8, height * 0.58);
  return { cx: width / 2, cy: height * 0.36, room };
}
