// The reading background. Swaps the image when the current scene moves to another place (D14) and
// draws a moiré of two drifting ring families: the resonance made visible. It is absent in the
// office and the record, faint on the first days, and thicker as the runaway goes on. Body text
// sits on opaque panels above it, so it never crosses the words.
import { BACKGROUNDS, backgroundFor, imageSet, type BackgroundId } from "../../data/hizumi/backgrounds";
import { createScene } from "../_shared/scene-runtime";
import { moireStrength } from "./backdrop-core";
import { SCENE_EVENT, type SceneChange } from "./scene-events";
import { SETTINGS_EVENT, motionAllowed, type SettingsChange } from "./settings-core";

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

export function setupBackdrop(): void {
  const root = document.querySelector<HTMLElement>("[data-hz-backdrop]");
  if (!root) return;
  const layers = Array.from(root.querySelectorAll<HTMLElement>("[data-layer]"));
  const canvas = root.querySelector<HTMLCanvasElement>("[data-hz-moire]");
  const base = root.dataset.base ?? "/";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let active = layers.findIndex((layer) => layer.classList.contains("is-active"));
  let strength = 0;
  let target = 0;
  let running = false;
  let size = { width: 0, height: 0 };
  let still = () => {};

  const show = (id: BackgroundId, grade: string) => {
    const current = layers[active];
    if (current && current.dataset.bg === id && current.dataset.grade === grade) return;
    const next = layers[(active + 1) % layers.length];
    next.style.setProperty("--hz-bg", imageSet(`${base}${BACKGROUNDS[id].replace(/^\//, "")}`));
    next.dataset.bg = id;
    next.dataset.grade = grade;
    next.classList.add("is-active");
    current?.classList.remove("is-active");
    active = layers.indexOf(next);
  };

  window.addEventListener(SCENE_EVENT, (event) => {
    const scene = (event as CustomEvent<SceneChange>).detail;
    const choice = backgroundFor({ track: scene.track, chapter: scene.chapter, day: scene.day, time: scene.time, extra: scene.extra });
    show(choice.id, choice.grade);
    target = moireStrength(scene.track, scene.runaway);
    if (!running) still();
  });

  if (!canvas) return;
  let rings = 0;
  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, t: number) => {
    ctx.clearRect(0, 0, width, height);
    if (strength < 0.002) return;
    const step = 9;
    const maxR = Math.hypot(width, height) * 0.75;
    rings = Math.ceil(maxR / step);
    const centres = [
      [width * (0.5 + 0.06 * Math.sin(t * 0.05)), height * (0.48 + 0.05 * Math.cos(t * 0.041))],
      [width * (0.53 + 0.05 * Math.cos(t * 0.037)), height * (0.52 + 0.06 * Math.sin(t * 0.046))],
    ];
    ctx.lineWidth = 1;
    centres.forEach(([cx, cy], family) => {
      ctx.strokeStyle = family === 0 ? `rgba(169, 155, 255, ${strength})` : `rgba(169, 188, 203, ${strength * 0.9})`;
      ctx.beginPath();
      for (let i = 1; i <= rings; i += 1) {
        const r = i * step + (family === 1 ? step * 0.37 : 0);
        ctx.moveTo(cx + r, cy);
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
      }
      ctx.stroke();
    });
  };

  const scene = createScene({
    canvas,
    container: root,
    dprCap: 1.5,
    resize: (next) => {
      size = { width: next.width, height: next.height };
    },
    render: (ctx, frame) => {
      strength += (target - strength) * Math.min(1, frame.dt * 1.5);
      draw(ctx, frame.width, frame.height, frame.t);
    },
    reducedMotionFrame: (ctx, frame) => {
      strength = target;
      draw(ctx, frame.width, frame.height, 0);
    },
  });

  still = () => {
    const ctx = canvas.getContext("2d");
    if (!ctx || size.width === 0) return;
    strength = target;
    draw(ctx, size.width, size.height, 0);
  };

  const apply = () => {
    const moving = motionAllowed(store, reduce.matches);
    if (moving && !running) {
      scene.start();
      running = true;
    } else if (!moving && running) {
      scene.stop();
      running = false;
    }
    if (!moving) still();
  };

  scene.start();
  running = true;
  apply();
  reduce.addEventListener("change", apply);
  window.addEventListener(SETTINGS_EVENT, (event) => {
    if ((event as CustomEvent<SettingsChange>).detail.name === "motion") apply();
  });
}
