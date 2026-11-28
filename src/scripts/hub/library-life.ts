// The library's own life (world-core clock, weather and events): rain or snow beyond the
// lancet glass with a distant flash now and then, the candelabra burning down through the
// night, a star falling from the vault into the grimoire and the night librarian's lantern
// passing behind the stage shelf. Plain state and drawing; the scene decides where and when.

import { createRng } from "../_shared/scene-runtime";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

/* ------------------------------------------------------------------ the night */

/** Share of a fresh candle still standing on the candelabra at a point of the night (world-core night 0..1). */
export function candleLeft(night: number): number {
  return 1 - 0.72 * clamp(night, 0, 1);
}

/* ------------------------------------------------------------------ the lancet glass */

/** A lancet window in viewport px: centre x, width, the top of its point and its sill. */
export interface Glass {
  x: number;
  w: number;
  top: number;
  bottom: number;
}

/** The lancet's pointed arch, as the vault paints it. */
export function glassPath(g: G, l: Glass): void {
  const hw = l.w / 2;
  const spring = l.top + l.w * 0.87;
  g.beginPath();
  g.moveTo(l.x - hw, l.bottom);
  g.lineTo(l.x - hw, spring);
  g.arc(l.x + hw, spring, l.w, Math.PI, Math.PI * 1.335, false);
  g.arc(l.x - hw, spring, l.w, Math.PI * 1.665, 0, false);
  g.lineTo(l.x + hw, l.bottom);
  g.closePath();
}

/** Rain beyond the glass: thin fast streaks, and a few drops sliding slowly down its face. */
export function drawRainGlass(g: G, l: Glass, t: number, amount: number, seed: number): void {
  if (amount < 0.02) return;
  const rng = createRng(seed);
  const h = l.bottom - l.top;
  const n = Math.round(((l.w * h) / 420) * amount);
  g.strokeStyle = "rgb(168,184,232)";
  g.lineWidth = 1;
  g.globalAlpha = 0.3 * amount;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const speed = 380 + rng() * 220;
    const x = l.x - l.w / 2 + rng() * l.w;
    const len = 8 + rng() * 10;
    const y = l.top + ((rng() * (h + 40) + t * speed) % (h + 40)) - 20;
    g.moveTo(x, y);
    g.lineTo(x - len * 0.08, y + len);
  }
  g.stroke();
  g.fillStyle = "rgb(204,216,248)";
  for (let i = 0; i < 7; i++) {
    const x = l.x - l.w / 2 + 4 + rng() * (l.w - 8);
    const span = h + 30;
    const y = l.top + ((rng() * span + t * (5 + rng() * 12)) % span);
    g.globalAlpha = 0.5 * amount;
    g.fillRect(x - 0.9, y, 1.8, 2.4);
    g.globalAlpha = 0.15 * amount;
    g.fillRect(x - 0.4, y - 12, 0.8, 12);
  }
  g.globalAlpha = 1;
}

/** Snow beyond the glass: soft flakes drifting down with a slow sway. */
export function drawSnowGlass(g: G, l: Glass, t: number, amount: number, seed: number): void {
  if (amount < 0.02) return;
  const rng = createRng(seed);
  const h = l.bottom - l.top;
  const n = Math.round(((l.w * h) / 650) * amount);
  g.fillStyle = "rgb(234,240,255)";
  for (let i = 0; i < n; i++) {
    const speed = 12 + rng() * 22;
    const size = 0.8 + rng() * 1.6;
    const ph = rng() * TAU;
    const x = l.x - l.w / 2 + rng() * l.w + Math.sin(t * (0.5 + rng() * 0.5) + ph) * 6;
    const y = l.top + ((rng() * (h + 20) + t * speed) % (h + 20)) - 10;
    g.globalAlpha = (0.35 + 0.25 * size) * amount;
    g.fillRect(x, y, size, size);
  }
  g.globalAlpha = 1;
}

/** A distant flash behind the glass (0..1 of the event): a bright flicker, a second one, then a fading glow. */
export function lightningFlash(p: number): number {
  if (p < 0 || p > 1) return 0;
  const a = Math.exp(-(((p - 0.08) / 0.025) ** 2));
  const b = 0.7 * Math.exp(-(((p - 0.17) / 0.03) ** 2));
  const tail = p > 0.17 ? 0.25 * Math.exp(-(p - 0.17) * 10) : 0;
  return clamp(a + b + tail, 0, 1);
}

/* ------------------------------------------------------------------ the falling star */

/** A star's fall from the vault to the grimoire, viewport px: a gentle curve bent sideways by `bend`. */
export interface Fall {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  bend: number;
}

/** Share of the event spent falling; the rest is the glow on the open book. */
export const FALL_SHARE = 0.8;

/** The star's position at q (0..1 of the fall), eased in like a thing let go. */
export function fallAt(f: Fall, q: number, out: { x: number; y: number }): { x: number; y: number } {
  const u = clamp(q, 0, 1);
  const e = u * u * (1.6 - 0.6 * u);
  const mx = (f.fromX + f.toX) / 2 + (f.toY - f.fromY) * f.bend;
  const my = (f.fromY + f.toY) / 2 - (f.toX - f.fromX) * f.bend;
  out.x = (1 - e) * (1 - e) * f.fromX + 2 * (1 - e) * e * mx + e * e * f.toX;
  out.y = (1 - e) * (1 - e) * f.fromY + 2 * (1 - e) * e * my + e * e * f.toY;
  return out;
}

/**
 * The falling star at p (0..1 of the event): a bright head with a tapering tail while it falls,
 * then a glow settling on the book. `ox, oy` shift it into a window canvas.
 */
export function drawFall(g: G, f: Fall, p: number, dot: HTMLCanvasElement, flare: HTMLCanvasElement, ox = 0, oy = 0): void {
  const at = { x: 0, y: 0 };
  g.globalCompositeOperation = "lighter";
  if (p < FALL_SHARE) {
    const q = p / FALL_SHARE;
    const show = smooth(0, 0.08, q);
    // A thin streak along the last stretch of the fall, so the tail reads as one line.
    fallAt(f, Math.max(0, q - 0.2), at);
    const tx = at.x - ox;
    const ty = at.y - oy;
    fallAt(f, q, at);
    const streak = g.createLinearGradient(tx, ty, at.x - ox, at.y - oy);
    streak.addColorStop(0, "rgba(255,214,140,0)");
    streak.addColorStop(1, `rgba(255,232,180,${(0.6 * show).toFixed(3)})`);
    g.strokeStyle = streak;
    g.lineWidth = 1.6;
    g.beginPath();
    for (let j = 10; j >= 0; j--) {
      fallAt(f, Math.max(0, q - j * 0.02), at);
      if (j === 10) g.moveTo(at.x - ox, at.y - oy);
      else g.lineTo(at.x - ox, at.y - oy);
    }
    g.stroke();
    for (let j = 11; j >= 0; j--) {
      fallAt(f, q - j * 0.012, at);
      const s = (11 - j) * 0.6 + 1.2;
      g.globalAlpha = (1 - j / 12) * 0.7 * show;
      g.drawImage(dot, at.x - ox - s, at.y - oy - s, s * 2, s * 2);
    }
    fallAt(f, q, at);
    g.globalAlpha = show;
    g.drawImage(flare, at.x - ox - 12, at.y - oy - 12, 24, 24);
  } else {
    const k = 1 - smooth(FALL_SHARE, 1, p);
    const r = 26 + 30 * (1 - k);
    g.globalAlpha = 0.8 * k;
    g.drawImage(dot, f.toX - ox - r, f.toY - oy - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
}

/* ------------------------------------------------------------------ the night librarian */

/** The lantern's x behind the stage shelf at p (0..1 of the walk): across, a pause to look at the books, on. */
export function librarianX(p: number, x0: number, x1: number): number {
  const u = p < 0.42 ? (p / 0.42) * 0.5 : p < 0.58 ? 0.5 : 0.5 + ((p - 0.58) / 0.42) * 0.5;
  return x0 + (x1 - x0) * u;
}

/** Whether the librarian is walking (not paused) at p. */
export const librarianWalking = (p: number): boolean => p < 0.42 || p > 0.58;

/**
 * The lantern carried behind the shelf: its warm light on the back wall (the tomes drawn after
 * it stand dark against it), the lamp itself swinging a little with each step.
 */
export function drawLantern(g: G, x: number, y: number, t: number, p: number, glow: HTMLCanvasElement): void {
  const fade = smooth(0, 0.08, p) * (1 - smooth(0.92, 1, p));
  if (fade < 0.02) return;
  const walking = librarianWalking(p);
  const bob = walking ? Math.abs(Math.sin(t * 3.4)) * 2 : 0;
  const swing = walking ? Math.sin(t * 3.4) * 0.12 : Math.sin(t * 1.1) * 0.04;
  const ly = y - bob;
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = 0.68 * fade;
  g.drawImage(glow, x - 115, ly - 115, 230, 230);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  g.save();
  g.translate(x, ly - 14);
  g.rotate(swing);
  g.globalAlpha = fade;
  g.strokeStyle = "rgba(60,44,28,0.9)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, -4);
  g.lineTo(0, 6);
  g.stroke();
  g.fillStyle = "rgba(255,214,140,0.95)";
  g.fillRect(-2.5, 6, 5, 7);
  g.fillStyle = "rgba(60,44,28,0.9)";
  g.fillRect(-3.2, 5, 6.4, 1.4);
  g.fillRect(-3.2, 13, 6.4, 1.4);
  g.globalAlpha = 1;
  g.restore();
}
