// Act III: day four. Sand on a steel plate. As the frequency rises the grains are shaken off the
// moving parts and gather on the still lines between them: the standing waves of a resonating hull
// made visible (Chladni figures). The reader raises the frequency (button or a sideways drag); the
// plate climbs by itself if left alone, and the act begins after the last figure settles.
import { COLOR, FONT_MONO, pressButton, stageCanvas, stageCentre, stillCanvas, type ActSceneContext, type ActSceneHandle } from "./kit";
import { MODES, chladni, chladniGradient as gradient } from "./sand-core";

const AUTO_STEP_S = 3.4;
const END_AFTER_LAST_S = 3;

interface Grains {
  x: Float32Array;
  y: Float32Array;
}

function makeGrains(count: number, seed = 7): Grains {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    x[i] = rand();
    y[i] = rand();
  }
  return { x, y };
}

/** Moves every grain toward the nearest still line; grains on moving plate bounce more. */
function shake(grains: Grains, n: number, m: number, dt: number, rand: () => number) {
  const count = grains.x.length;
  for (let i = 0; i < count; i += 1) {
    const x = grains.x[i];
    const y = grains.y[i];
    const a = chladni(n, m, x, y);
    const [gx, gy] = gradient(n, m, x, y);
    const pull = 0.012 * a;
    const bounce = 0.02 * Math.abs(a);
    let nx = x - pull * gx * dt * 60 + (rand() - 0.5) * bounce;
    let ny = y - pull * gy * dt * 60 + (rand() - 0.5) * bounce;
    nx = nx < 0 ? -nx : nx > 1 ? 2 - nx : nx;
    ny = ny < 0 ? -ny : ny > 1 ? 2 - ny : ny;
    grains.x[i] = nx;
    grains.y[i] = ny;
  }
}

function drawPlate(g: CanvasRenderingContext2D, width: number, height: number, grains: Grains, mode: readonly [number, number], hum: number) {
  const { cx, cy, room } = stageCentre(width, height);
  const side = Math.min(room, width * 0.72);
  const left = cx - side / 2;
  const top = cy - side / 2 + 10;
  g.fillStyle = COLOR.night;
  g.fillRect(0, 0, width, height);
  // the hum around the plate
  for (let i = 0; i < 3; i += 1) {
    g.strokeStyle = `rgba(169, 155, 255, ${0.12 + hum * 0.1 - i * 0.03})`;
    g.lineWidth = 1;
    g.strokeRect(left - 10 - i * 9 - hum * 3, top - 10 - i * 9 - hum * 3, side + 20 + i * 18 + hum * 6, side + 20 + i * 18 + hum * 6);
  }
  const plate = g.createLinearGradient(left, top, left + side, top + side);
  plate.addColorStop(0, COLOR.steelLight);
  plate.addColorStop(1, COLOR.steel);
  g.fillStyle = plate;
  g.fillRect(left, top, side, side);
  g.strokeStyle = "rgba(169, 155, 255, 0.55)";
  g.strokeRect(left + 0.5, top + 0.5, side - 1, side - 1);
  // grains
  g.fillStyle = COLOR.sand;
  const size = side > 380 ? 1.6 : 1.3;
  for (let i = 0; i < grains.x.length; i += 1) {
    g.fillRect(left + grains.x[i] * side, top + grains.y[i] * side, size, size);
  }
  g.fillStyle = COLOR.dim;
  g.font = `11px ${FONT_MONO}`;
  g.textAlign = "left";
  g.fillText(`MODE ${mode[0]}·${mode[1]}`, left, top - 22);
}

export function play(ctx: ActSceneContext): ActSceneHandle {
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const grains = makeGrains(small ? 1600 : 2800);
  let seed = 11;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  let modeIndex = 0;
  let stepAt = 0;
  let lastAt = -1;
  let completed = false;
  let dragFrom: number | null = null;
  let time = 0;
  ctx.sfx("hum");

  const next = () => {
    if (modeIndex >= MODES.length - 1) return;
    modeIndex += 1;
    stepAt = time;
    if (modeIndex === MODES.length - 1) {
      lastAt = time;
      up.disabled = true;
    }
  };
  const up = pressButton(ctx.controls, "เพิ่มความถี่", next);

  const { scene } = stageCanvas(
    ctx.stage,
    (g, frame) => {
      const { width, height, t, dt } = frame;
      time = t;
      if (t - stepAt > AUTO_STEP_S) next();
      const mode = MODES[modeIndex];
      shake(grains, mode[0], mode[1], dt, rand);
      if (!completed && lastAt >= 0 && t - lastAt > END_AFTER_LAST_S) {
        completed = true;
        ctx.complete();
      }
      drawPlate(g, width, height, grains, mode, 0.5 + 0.5 * Math.sin(t * (4 + modeIndex * 2)));
    },
    (pointer) => {
      if (!pointer.down) {
        dragFrom = null;
        return;
      }
      if (dragFrom === null) dragFrom = pointer.x;
      else if (pointer.x - dragFrom > 60) {
        dragFrom = pointer.x;
        next();
      }
    },
  );
  scene.start();
  return {
    pause: () => scene.stop(),
    dispose: () => scene.destroy(),
  };
}

export function still(ctx: ActSceneContext): () => void {
  const grains = makeGrains(2400);
  let seed = 3;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const mode = MODES[3];
  for (let i = 0; i < 260; i += 1) shake(grains, mode[0], mode[1], 1 / 30, rand);
  return stillCanvas(ctx.stage, (g, width, height) => drawPlate(g, width, height, grains, mode, 0.3));
}
