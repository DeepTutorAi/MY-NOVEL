// The skyglass city's own life (world-core clock, weather and events): residents' lights
// through the night, elevator cabins in the far towers, stars over the ring, the ring tether
// and the liner that rides it, a station signal running round the ring, a starling
// murmuration over the afterglow, the cloud sea, and walkers under the plaza lamps.
// State is plain data; drawing takes a 2d context and viewport numbers.

import { clamp, lerp, smoothstep } from "./world/geom";
import { PAL, TAU, hex, rgba, ringPoint, type CityTower, type Ring } from "./skyglass-core";

type G = CanvasRenderingContext2D;

const CABIN = hex("#ffe4bd");
const BIRD = hex("#0c1019");
const SILHOUETTE = hex("#0b0f15");

const easeInOut = (u: number) => u * u * (3 - 2 * u);

/** Piecewise-linear lookup on ascending x knots. */
function knots(points: readonly (readonly [number, number])[], x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return points[points.length - 1][1];
}

/* ------------------------------------------------------------------ the night */

const RESIDENTS: readonly (readonly [number, number])[] = [
  [0, 0.1],
  [0.2, 0.15],
  [0.45, 0.1],
  [0.7, 0.035],
  [0.88, 0.04],
  [1, 0.07],
];

/** Share of far windows lit by the people who live there (world-core night 0..1): busy evenings, few after midnight, kitchens before dawn. */
export function residentDensity(night: number): number {
  return knots(RESIDENTS, clamp(night, 0, 1));
}

/**
 * How far the real night darkens the sky above the scroll's own blue hour to night (0..0.6):
 * none in the evening, most after midnight, easing back toward the pre-dawn blue.
 */
export function nightLift(night: number): number {
  return 0.6 * smoothstep(0.25, 0.75, night) * (1 - 0.7 * smoothstep(0.86, 1, night));
}

/** Stars over the city: a few bright ones at blue hour, more as the sky darkens; haze hides half. */
export function starAmount(phase: number, haze: boolean): number {
  return clamp(0.12 + 0.88 * smoothstep(0.15, 0.85, phase), 0, 1) * (haze ? 0.5 : 1);
}

/* ------------------------------------------------------------------ elevators */

export interface Elevator {
  x: number;
  top: number;
  bottom: number;
  from: number;
  to: number;
  at: number;
  dur: number;
  hold: number;
}

/** Cabins in the tallest, spread-out towers of the two nearer layers (strip coordinates). */
export function createElevators(towers: readonly CityTower[], stripH: number, count: number, rng: () => number): Elevator[] {
  const tall = towers.filter((t) => t.layer > 0 && t.w >= 12 && stripH - t.top > 140).sort((a, b) => a.top - b.top);
  const picked: CityTower[] = [];
  for (const t of tall) {
    if (picked.length >= count) break;
    if (!picked.some((p) => Math.abs(p.x - t.x) < 70)) picked.push(t);
  }
  return picked.map((t) => {
    const top = t.top + 16;
    const bottom = Math.min(stripH - 24, t.top + 260);
    const y = lerp(top, bottom, rng());
    return { x: Math.round(t.x + t.w * (0.3 + 0.4 * rng())), top, bottom, from: y, to: y, at: 0, dur: 1, hold: rng() * 6 };
  });
}

export function elevatorY(e: Elevator, t: number): number {
  return lerp(e.from, e.to, easeInOut(clamp((t - e.at) / e.dur, 0, 1)));
}

/** Sends each cabin that has waited out its hold to another floor. */
export function stepElevators(list: Elevator[], t: number, rng: () => number): void {
  for (const e of list) {
    if (t < e.at + e.dur + e.hold) continue;
    const y = elevatorY(e, t);
    e.from = y;
    e.to = lerp(e.top, e.bottom, rng());
    e.at = t;
    e.dur = Math.max(1.2, Math.abs(e.to - y) / (36 + 30 * rng()));
    e.hold = 2 + rng() * 9;
  }
}

/** Shafts as faint hairlines, cabins as small warm lights; y0 is the strip's viewport y. */
export function drawElevators(g: G, list: readonly Elevator[], count: number, t: number, y0: number, alpha: number): void {
  const n = Math.min(count, list.length);
  if (alpha < 0.02 || n === 0) return;
  g.fillStyle = rgba(PAL.pearl, 0.05 * alpha);
  for (let i = 0; i < n; i++) g.fillRect(list[i].x, list[i].top + y0, 1, list[i].bottom - list[i].top);
  g.fillStyle = rgba(PAL.window, 0.18 * alpha);
  for (let i = 0; i < n; i++) g.fillRect(list[i].x - 2, elevatorY(list[i], t) + y0 - 3, 5, 9);
  g.fillStyle = rgba(CABIN, 0.9 * alpha);
  for (let i = 0; i < n; i++) g.fillRect(list[i].x - 0.5, elevatorY(list[i], t) + y0 - 1, 2, 4);
}

/* ------------------------------------------------------------------ stars */

export interface Star {
  x: number;
  y: number;
  a: number;
  phase: number;
}

/** Stars in the upper half of the sky (viewport fractions), mostly faint. */
export function createStars(count: number, rng: () => number): Star[] {
  return Array.from({ length: count }, () => ({ x: rng(), y: rng() ** 1.3 * 0.5, a: 0.25 + 0.75 * rng() ** 3, phase: rng() * TAU }));
}

/** The first `amount` share of the stars, twinkling slowly (well under 0.5 Hz), never over text or cards. */
export function drawStars(g: G, stars: readonly Star[], W: number, H: number, dy: number, amount: number, t: number, hidden: (x: number, y: number) => boolean): void {
  const n = Math.round(stars.length * clamp(amount, 0, 1));
  if (n === 0) return;
  g.fillStyle = rgba(PAL.pearl);
  for (let i = 0; i < n; i++) {
    const s = stars[i];
    const x = s.x * W;
    const y = s.y * H + dy;
    if (hidden(x, y)) continue;
    g.globalAlpha = Math.min(1, 0.2 + s.a) * (0.8 + 0.2 * Math.sin(t * 0.5 + s.phase));
    const r = s.a > 0.75 ? 2 : s.a > 0.45 ? 1.5 : 1.2;
    g.fillRect(x, y, r, r);
  }
  g.globalAlpha = 1;
}

/* ------------------------------------------------------------------ ring: tether, liner, signal */

export interface Tether {
  /** Ring parameter of the anchor. */
  u: number;
  x: number;
  /** The tower the tether lands on (strip coordinates). */
  crown: number;
}

/**
 * A tether from the ring down to the tallest far tower inside the right gutter; null when the
 * gutter is too narrow (phones) or the ring does not reach over it.
 */
export function placeTether(ring: Ring, towers: readonly CityTower[], left: number, right: number): Tether | null {
  if (right - left < 60) return null;
  let best: CityTower | null = null;
  for (const t of towers) {
    const cx = t.x + t.w / 2;
    if (t.layer === 0 || cx < left + 16 || cx > right - 16) continue;
    if (!best || t.top < best.top) best = t;
  }
  if (!best) return null;
  const x = Math.round(best.x + best.w / 2);
  const c = (ring.cx - x) / ring.rx;
  if (Math.abs(c) > 0.98) return null;
  return { u: Math.acos(c) / Math.PI, x, crown: best.top };
}

export interface TetherDraw {
  tether: Tether;
  ring: Ring;
  /** Ring offset (scroll parallax). */
  ringDy: number;
  /** Viewport y of the strip top. */
  cityY: number;
  /** Liner progress 0..1, or -1 for none. */
  liner: number;
  glow: HTMLCanvasElement;
  hidden: (x: number, y: number) => boolean;
  alpha: number;
}

/** The share of a liner run spent descending; the rest it rests at the crown. */
export const LINER_DESCENT = 0.7;

/** The tether as a dashed-where-covered hairline, its anchor module, and the liner riding down it. */
export function drawTether(g: G, d: TetherDraw): void {
  const top = ringPoint(d.ring, d.tether.u).y + d.ringDy;
  const bottom = d.cityY + d.tether.crown;
  const x = d.tether.x;
  if (bottom - top < 40 || d.alpha < 0.02) return;
  g.fillStyle = rgba(PAL.pearl, 0.16 * d.alpha);
  for (let y = top; y < bottom; y += 6) if (!d.hidden(x, y)) g.fillRect(x, y, 1, 5);
  if (!d.hidden(x, top)) {
    g.fillStyle = rgba(PAL.ringLit, 0.7 * d.alpha);
    g.fillRect(x - 3, top - 2, 7, 4);
  }
  if (d.liner < 0) return;
  const descend = clamp(d.liner / LINER_DESCENT, 0, 1);
  const y = lerp(top, bottom - 6, easeInOut(descend));
  const fade = smoothstep(0, 0.05, d.liner) * (1 - smoothstep(0.92, 1, d.liner));
  if (d.liner > LINER_DESCENT) {
    // Docked: the crown takes the liner's light and lets it go.
    const k = 1 - (d.liner - LINER_DESCENT) / (1 - LINER_DESCENT);
    g.globalAlpha = 0.6 * k * d.alpha;
    g.drawImage(d.glow, x - 40, bottom - 40, 80, 80);
  }
  if (d.hidden(x, y)) {
    g.globalAlpha = 1;
    return;
  }
  const trail = g.createLinearGradient(0, y - 46, 0, y);
  trail.addColorStop(0, rgba(PAL.pearl, 0));
  trail.addColorStop(1, rgba(PAL.pearl, 0.35 * fade * d.alpha));
  g.globalAlpha = 1;
  g.fillStyle = trail;
  if (descend < 1) g.fillRect(x - 0.5, y - 46, 2, 46);
  g.globalAlpha = 0.85 * fade * d.alpha;
  g.drawImage(d.glow, x - 16, y - 16, 32, 32);
  g.globalAlpha = 1;
  g.fillStyle = rgba(CABIN, 0.95 * fade * d.alpha);
  g.fillRect(x - 1.5, y - 2.5, 4, 6);
}

/** A light running round the ring from west to east with a short tail. */
export function drawRingSignal(g: G, ring: Ring, dy: number, u: number, hidden: (x: number, y: number) => boolean, alpha: number): void {
  for (let k = 0; k < 14; k++) {
    const q = ringPoint(ring, u - k * 0.004);
    const y = q.y + dy;
    if (u - k * 0.004 < 0 || hidden(q.x, y)) continue;
    g.fillStyle = rgba(PAL.sun, (k === 0 ? 1 : 0.6 * (1 - k / 14)) * alpha);
    const r = k === 0 ? 3.4 : 2.2;
    g.fillRect(q.x - r / 2, y - r / 2, r, r);
  }
}

/* ------------------------------------------------------------------ murmuration */

/** Birds as offsets inside the flock's unit disc (x, y) and a wing phase, three floats each. */
export function createFlock(count: number, rng: () => number): Float32Array {
  const birds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU;
    const r = Math.sqrt(rng()) * (0.7 + 0.3 * rng());
    birds[i * 3] = Math.cos(a) * r;
    birds[i * 3 + 1] = Math.sin(a) * r;
    birds[i * 3 + 2] = rng() * TAU;
  }
  return birds;
}

export interface FlockDraw {
  /** Event progress 0..1. */
  p: number;
  t: number;
  x0: number;
  x1: number;
  y: number;
  count: number;
  alpha: number;
}

/** A flock crossing low over the afterglow, its shape stretching, folding and turning as one. */
export function drawFlock(g: G, birds: Float32Array, d: FlockDraw): void {
  const fade = smoothstep(0, 0.12, d.p) * (1 - smoothstep(0.86, 1, d.p)) * d.alpha;
  if (fade < 0.02) return;
  const cx = lerp(d.x0, d.x1, d.p) + Math.sin(d.t * 0.21) * 60;
  const cy = d.y + Math.sin(d.t * 0.33) * 18;
  const rx = 100 + 55 * Math.sin(d.t * 0.47);
  const ry = 26 + 16 * Math.sin(d.t * 0.61 + 1);
  const rot = 0.35 * Math.sin(d.t * 0.13);
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  g.fillStyle = rgba(BIRD, 0.8 * fade);
  const n = Math.min(d.count, birds.length / 3);
  for (let i = 0; i < n; i++) {
    const ox = birds[i * 3];
    const oy = birds[i * 3 + 1];
    const ph = birds[i * 3 + 2];
    const px = ox * rx + 3 * Math.sin(d.t * 1.7 + ph) + 12 * Math.sin(d.t * 0.9 + oy * 3);
    const py = oy * ry + 2 * Math.cos(d.t * 2.1 + ph);
    const wing = Math.sin(d.t * 9 + ph) > 0 ? 1.1 : 0.7;
    g.fillRect(cx + px * cos - py * sin, cy + px * sin + py * cos, 1.7, wing);
  }
}

/* ------------------------------------------------------------------ cloud sea */

/**
 * One tileable bank of low cloud into `canvas`: a billowing crest (noise sampled round a
 * circle, so the tile wraps), moonlit on top and warm underneath from the streets below.
 */
export function paintCloudBank(canvas: HTMLCanvasElement, g: G, noise: (x: number, y: number) => number): void {
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);
  const crest = (x: number) => {
    const a = (x / w) * TAU;
    return h * (0.36 + 0.16 * noise(Math.cos(a) * 1.2 + 3, Math.sin(a) * 1.2) + 0.07 * noise(Math.cos(a) * 3.4, Math.sin(a) * 3.4 + 7));
  };
  const body = g.createLinearGradient(0, h * 0.15, 0, h);
  body.addColorStop(0, "rgba(150,160,190,0.92)");
  body.addColorStop(0.35, "rgba(98,108,140,0.9)");
  body.addColorStop(0.75, "rgba(64,72,102,0.86)");
  body.addColorStop(1, "rgba(112,92,86,0.8)");
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w; x += 4) g.lineTo(x, crest(x));
  g.lineTo(w, h);
  g.closePath();
  g.fill();
  // Billows along the crest: round puffs, wrapped at the tile edges.
  for (let x = 0; x < w; x += 22) {
    const r = 9 + 9 * (0.5 + 0.5 * noise(x * 0.07, 11));
    for (const ox of [x, x - w, x + w]) {
      g.beginPath();
      g.arc(ox, crest(x) + r * 0.55, r, 0, TAU);
      g.fill();
    }
  }
  // Moonlight catching the tops.
  g.globalCompositeOperation = "source-atop";
  const rim = g.createLinearGradient(0, h * 0.12, 0, h * 0.6);
  rim.addColorStop(0, "rgba(238,241,244,0.35)");
  rim.addColorStop(1, "rgba(238,241,244,0)");
  g.fillStyle = rim;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
}

/** Two banks of low cloud drifting round the towers' feet, the nearer one lower, larger and brighter. */
export function drawCloudSea(g: G, tile: HTMLCanvasElement | undefined, W: number, y: number, h: number, t: number, alpha: number): void {
  if (!tile || alpha < 0.02) return;
  for (let k = 0; k < 2; k++) {
    const th = h * (k ? 1 : 0.72);
    const tw = th * (tile.width / tile.height);
    const off = -(((t * (2.4 + k * 2)) % tw) + tw) % tw;
    g.globalAlpha = alpha * (k ? 0.95 : 0.7);
    const ly = y + (k ? h * 0.2 : 0);
    for (let x = off + (k ? tw * 0.37 : 0) - tw; x < W; x += tw) g.drawImage(tile, x, ly, tw + 1, th);
  }
  g.globalAlpha = 1;
}

/* ------------------------------------------------------------------ plaza */

export interface Walker {
  x: number;
  dir: 1 | -1;
  speed: number;
  wait: number;
  phase: number;
  walking: boolean;
}

export function createWalkers(count: number, rng: () => number): Walker[] {
  return Array.from({ length: count }, () => ({ x: 0, dir: 1 as const, speed: 18, wait: 2 + rng() * 14, phase: rng() * TAU, walking: false }));
}

/** Walkers cross the promenade one way, then wait a while before someone else comes. */
export function stepWalkers(list: Walker[], dt: number, from: number, to: number, out: boolean, rng: () => number): void {
  for (const w of list) {
    if (!w.walking) {
      w.wait -= dt;
      if (w.wait > 0 || out) continue;
      w.walking = true;
      w.dir = rng() < 0.5 ? 1 : -1;
      w.speed = 16 + rng() * 12;
      w.x = w.dir === 1 ? from - 10 : to + 10;
      continue;
    }
    w.x += w.dir * w.speed * dt;
    w.phase += dt * w.speed * 0.32;
    if (w.x < from - 20 || w.x > to + 20) {
      w.walking = false;
      w.wait = 8 + rng() * 24;
    }
  }
}

export interface PlazaDraw {
  w: number;
  /** Promenade line (feet) in window px. */
  y: number;
  shellL: number;
  shellR: number;
  walkers: readonly Walker[];
  glow: HTMLCanvasElement;
  /** 0..1 how bright the lamps are (on through the night, dimmer before dawn). */
  lamps: number;
  /** The pool in window px (h 0 when there is no room for it): it carries the lamps' reflections. */
  pool: { x: number; y: number; w: number; h: number };
  /** Seconds, for the ripple in the reflections; 0 holds them still. */
  t: number;
}

/** Lamp posts along the promenade with warm pools on the stone and in the water, slim trees near the shell edges, and the walkers. */
export function drawPlaza(g: G, d: PlazaDraw): void {
  const { y, pool } = d;
  const span = d.shellR - d.shellL;
  const count = Math.max(2, Math.round(span / 150));
  for (let k = 0; k <= count; k++) {
    const x = Math.round(d.shellL + (span * k) / count);
    g.globalAlpha = 0.45 * d.lamps;
    g.drawImage(d.glow, x - 46, y - 26, 92, 40);
    g.globalAlpha = 1;
    g.fillStyle = rgba(SILHOUETTE, 0.9);
    g.fillRect(x, y - 22, 1.5, 22);
    g.fillStyle = rgba(CABIN, 0.9 * d.lamps);
    g.fillRect(x - 1.5, y - 25, 4.5, 3);
    if (pool.h > 12 && x > pool.x + 8 && x < pool.x + pool.w - 8) {
      // The lamp in the water: a broken warm streak that wavers.
      const len = Math.min(pool.h - 4, 46);
      for (let s = 0; s < len; s += 3) {
        const wob = d.t === 0 ? 0 : 1.6 * Math.sin(d.t * 1.3 + s * 0.45 + k);
        g.fillStyle = rgba(PAL.window, 0.32 * d.lamps * (1 - s / len));
        g.fillRect(x - 1.5 + wob, pool.y + 2 + s, 4.5 - (s / len) * 2, 2);
      }
    }
  }
  for (const [x, s] of [
    [d.shellL + 26, 1],
    [d.shellR - 26, -1],
  ] as const) {
    if (x < -20 || x > d.w + 20) continue;
    g.fillStyle = rgba(SILHOUETTE, 0.92);
    g.fillRect(x - 1, y - 34, 2.5, 34);
    g.beginPath();
    g.ellipse(x + s * 2, y - 44, 13, 17, 0, 0, TAU);
    g.ellipse(x - s * 6, y - 36, 9, 10, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = rgba(SILHOUETTE, 0.92);
  for (const w of d.walkers) {
    if (!w.walking) continue;
    const step = Math.sin(w.phase);
    g.fillRect(w.x - 1.3, y - 13, 2.6, 8);
    g.beginPath();
    g.arc(w.x, y - 15, 1.6, 0, TAU);
    g.fill();
    g.fillRect(w.x - 0.8 + step * 1.2, y - 5, 1, 5);
    g.fillRect(w.x + 0.2 - step * 1.2, y - 5, 1, 5);
  }
}
