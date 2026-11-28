// The canal's own life (world-core clock, weather and events): the moon's path on the
// water, fish rising, a sampan with its lantern crossing the river and a passing shower
// (river mist is the shared drawMist in scene-paint). Plain state and drawing; the scene
// decides where and when.

import { createRng } from "../_shared/scene-runtime";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

/* ------------------------------------------------------------------ the night */

const RESIDENTS: readonly (readonly [number, number])[] = [
  [0, 0.7],
  [0.2, 0.8],
  [0.45, 0.45],
  [0.7, 0.12],
  [0.88, 0.12],
  [1, 0.35],
];

/** Share of the neighbours' lamps lit (world-core night 0..1): most at supper, a few late, cooking fires before dawn. */
export function canalResidents(night: number): number {
  const x = clamp(night, 0, 1);
  for (let i = 1; i < RESIDENTS.length; i++) {
    const [x0, y0] = RESIDENTS[i - 1];
    const [x1, y1] = RESIDENTS[i];
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return RESIDENTS[RESIDENTS.length - 1][1];
}

/** How bright the moon's path is: its lit fraction, nothing at new moon. */
export function moonPathStrength(phase: number): number {
  const lit = (1 - Math.cos(phase * TAU)) / 2;
  return smooth(0.08, 0.7, lit);
}

/* ------------------------------------------------------------------ moon path */

export interface MoonPathDraw {
  /** The moon's x in the window. */
  x: number;
  /** Water from y0 (far) to y1 (near), window px. */
  y0: number;
  y1: number;
  t: number;
  /** 0..1 (moonPathStrength, dimmed by weather). */
  strength: number;
  /** Half width of the path at the far and the near edge. */
  near: number;
  far: number;
  seed: number;
  /** False draws the still: the same glints, held. */
  moving: boolean;
  scale: number;
}

/** The moon's glitter path: short bright dashes in a column under the moon, widening toward the viewer. */
export function drawMoonPath(g: G, d: MoonPathDraw): void {
  if (d.strength < 0.03 || d.y1 - d.y0 < 4) return;
  const rng = createRng(d.seed);
  const rows = Math.min(60, Math.round((d.y1 - d.y0) / 2.4));
  g.fillStyle = "#e3eef6";
  for (let k = 0; k < rows; k++) {
    const depth = rng();
    const y = d.y0 + 2 + depth * (d.y1 - d.y0 - 4);
    const u = (y - d.y0) / Math.max(1, d.y1 - d.y0);
    const half = d.far + (d.near - d.far) * u;
    const off = (rng() - 0.5) * 2 * half * (0.35 + 0.65 * rng());
    const speed = 0.8 + rng() * 2.2;
    const ph = rng() * TAU;
    let a = d.moving ? Math.sin(d.t * speed + ph) : 0.35 + 0.35 * Math.sin(ph);
    if (a <= 0) continue;
    // The core of the path is brighter than its fringe.
    a = a * a * (0.75 - 0.45 * Math.abs(off) / Math.max(1, half)) * d.strength;
    const drift = d.moving ? Math.sin(d.t * 0.7 + k) * 1.5 * d.scale : 0;
    g.globalAlpha = clamp(a, 0, 0.85);
    g.fillRect(d.x + off + drift, y, (3 + rng() * 10 * (0.4 + u)) * d.scale, 1);
  }
  g.globalAlpha = 1;
}

/**
 * A far lamp's reflection: a short, broken column of warm glints under it that widens with
 * depth and fades, shimmering while the scene moves (held still otherwise).
 */
export function drawLampGlints(g: G, x: number, y0: number, len: number, t: number, moving: boolean, scale: number, seed: number): void {
  const rng = createRng(seed);
  const rows = Math.max(4, Math.min(14, Math.round(len / (3.2 * scale))));
  g.fillStyle = "rgb(255,198,124)";
  for (let k = 0; k < rows; k++) {
    const u = (k + rng() * 0.6) / rows;
    const half = (0.8 + 2.6 * u) * scale * (0.6 + 0.8 * rng());
    const off = (rng() - 0.5) * 2.4 * scale * (0.3 + u);
    const ph = rng() * TAU;
    const speed = 1.2 + rng() * 2;
    const shimmer = moving ? 0.55 + 0.45 * Math.sin(t * speed + ph) : 0.75;
    g.globalAlpha = 0.42 * (1 - u) * shimmer;
    g.fillRect(x + off - half, y0 + u * len, half * 2, Math.max(1, 0.9 * scale));
  }
  g.globalAlpha = 1;
}

/* ------------------------------------------------------------------ fish */

export interface FishRing {
  x: number;
  y: number;
  t: number;
}

/** A fish rising: two thin rings spreading flat on the water and fading in 2.4 s. */
export function drawFishRings(g: G, rings: readonly FishRing[], t: number, scale: number, flat: number): void {
  g.strokeStyle = "rgb(170,205,222)";
  g.lineWidth = Math.max(0.7, 0.8 * scale);
  for (const r of rings) {
    const age = t - r.t;
    if (age < 0 || age > 2.4) continue;
    for (const lag of [0, 0.45]) {
      const a = age - lag;
      if (a <= 0) continue;
      const rr = (4 + a * 16) * scale;
      g.globalAlpha = 0.32 * (1 - a / (2.4 - lag));
      g.beginPath();
      g.ellipse(r.x, r.y, rr, rr * flat, 0, 0, TAU);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}

/* ------------------------------------------------------------------ sampan */

export interface SampanDraw {
  /** Event progress 0..1: the boat crosses from right to left. */
  p: number;
  t: number;
  x0: number;
  x1: number;
  /** Waterline y, window px. */
  y: number;
  scale: number;
  warm: HTMLCanvasElement;
}

/** The sampan's x at progress p (eased in and out of the window). */
export function sampanX(d: { p: number; x0: number; x1: number }): number {
  return d.x1 + (d.x0 - d.x1) * d.p;
}

/** A small sampan: a rower standing at the stern, a lantern on a pole at the bow, its light on the water. */
export function drawSampan(g: G, d: SampanDraw): void {
  const s = d.scale;
  const x = sampanX(d);
  const fade = smooth(0, 0.06, d.p) * (1 - smooth(0.94, 1, d.p));
  if (fade < 0.02) return;
  const bob = Math.sin(d.t * 1.7) * 0.6 * s;
  const y = d.y + bob;
  const len = 62 * s;
  // The lantern's column of light on the water first, under the hull.
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = 0.35 * fade;
  g.drawImage(d.warm, x - len * 0.42 - 6 * s, y + 1 * s, 12 * s, 30 * s);
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = fade;
  g.fillStyle = "#05090c";
  g.beginPath();
  g.moveTo(x - len / 2, y - 3 * s);
  g.quadraticCurveTo(x, y + 3.5 * s, x + len / 2, y - 3.5 * s);
  g.lineTo(x + len / 2 - 3 * s, y - 1 * s);
  g.quadraticCurveTo(x, y + 1 * s, x - len / 2 + 2 * s, y - 1 * s);
  g.closePath();
  g.fill();
  g.fillRect(x - len / 2, y - 3.4 * s, len, 1.6 * s);
  // The rower at the stern, leaning on the oar.
  const lean = Math.sin(d.t * 1.4) * 0.12;
  g.save();
  g.translate(x + len * 0.34, y - 3 * s);
  g.rotate(lean);
  g.fillRect(-1.3 * s, -11 * s, 2.6 * s, 11 * s);
  g.beginPath();
  g.arc(0, -12.4 * s, 1.7 * s, 0, TAU);
  g.fill();
  g.strokeStyle = "#05090c";
  g.lineWidth = Math.max(0.8, 0.9 * s);
  g.beginPath();
  g.moveTo(0, -8 * s);
  g.lineTo(9 * s, 7 * s);
  g.stroke();
  g.restore();
  // The lantern on its pole at the bow.
  const lx = x - len * 0.42;
  g.fillRect(lx - 0.5 * s, y - 13 * s, 1 * s, 10 * s);
  g.fillStyle = "#ffd28a";
  g.fillRect(lx - 1.6 * s, y - 15.5 * s, 3.2 * s, 3.6 * s);
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = 0.8 * fade;
  const gr = 13 * s;
  g.drawImage(d.warm, lx - gr, y - 13.7 * s - gr, gr * 2, gr * 2);
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
}

/* ------------------------------------------------------------------ weather */

/** Rain: thin slanting streaks over the sky canvas, denser in the middle of the shower. */
export function drawRain(g: G, W: number, H: number, t: number, amount: number, seed: number): void {
  if (amount < 0.02) return;
  const rng = createRng(seed);
  const n = Math.round(140 * amount);
  g.strokeStyle = "rgb(170,195,215)";
  g.lineWidth = 1;
  g.globalAlpha = 0.22 * amount;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const speed = 520 + rng() * 260;
    const x0 = rng() * (W + 80);
    const y = ((rng() * (H + 60) + t * speed) % (H + 60)) - 30;
    const x = x0 - (y + 30) * 0.12;
    const len = 12 + rng() * 12;
    g.moveTo(x, y);
    g.lineTo(x - len * 0.12, y + len);
  }
  g.stroke();
  g.globalAlpha = 1;
}
