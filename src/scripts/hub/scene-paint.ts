// Canvas helpers shared by the hub's painted scenes: offscreen surfaces, soft sprites,
// a dither tile for long gradients and a horizontally tiling band of mist. The sprite
// painters take an optional allocator, so a kit scene passes its surfaces ledger
// (ctx.surfaces.create) and the kit counts and releases what they make.

import { createRng, fbm2D } from "../_shared/scene-runtime";

const TAU = Math.PI * 2;

export interface Surface {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
}

export function surface(w: number, h: number): Surface {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  return { canvas, g: canvas.getContext("2d") as CanvasRenderingContext2D };
}

export type SurfaceAllocator = (w: number, h: number) => Surface;

export function release(...canvases: HTMLCanvasElement[]): void {
  for (const c of canvases) {
    c.width = 0;
    c.height = 0;
  }
}

export function radialSprite(
  size: number,
  stops: ReadonlyArray<readonly [number, string]>,
  create: SurfaceAllocator = surface,
): HTMLCanvasElement {
  const { canvas, g } = create(size, size);
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return canvas;
}

/** A soft dot with four thin spikes, for bright stars and big sparks. */
export function flareSprite(size: number, core: string, spike: string, create: SurfaceAllocator = surface): HTMLCanvasElement {
  const { canvas, g } = create(size, size);
  const r = size / 2;
  g.globalCompositeOperation = "lighter";
  const halo = g.createRadialGradient(r, r, 0, r, r, r * 0.5);
  halo.addColorStop(0, core);
  halo.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, size, size);
  g.translate(r, r);
  for (let i = 0; i < 2; i++) {
    g.rotate((i * Math.PI) / 2);
    const grad = g.createLinearGradient(-r, 0, r, 0);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.5, spike);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(-r, 0);
    g.quadraticCurveTo(0, -size * 0.022, r, 0);
    g.quadraticCurveTo(0, size * 0.022, -r, 0);
    g.fill();
  }
  return canvas;
}

/** A faint random tile laid over the sky so its long gradients do not show bands. */
export function paintDither(g: CanvasRenderingContext2D, w: number, h: number, rng: () => number): void {
  const { canvas, g: t } = surface(128, 128);
  const image = t.createImageData(128, 128);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = rng() < 0.5 ? 0 : 255;
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 2 + rng() * 2;
  }
  t.putImageData(image, 0, 0);
  const pattern = g.createPattern(canvas, "repeat");
  if (pattern) {
    g.fillStyle = pattern;
    g.fillRect(0, 0, w, h);
  }
  release(canvas);
}

/** A band of mist that tiles horizontally: its noise walks a circle, so both ends match. */
export function mistTile(
  noise: (x: number, y: number) => number,
  r: number,
  g: number,
  b: number,
  alpha: number,
  create: SurfaceAllocator = surface,
): HTMLCanvasElement {
  const w = 256;
  const h = 64;
  const { canvas, g: ctx } = create(w, h);
  const image = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const v = 1 - Math.abs(y / h - 0.55) * 2;
    for (let x = 0; x < w; x++) {
      const a = (x / w) * TAU;
      const n = fbm2D(noise, Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + y * 0.03, 4);
      const i = (y * w + x) * 4;
      image.data[i] = r;
      image.data[i + 1] = g;
      image.data[i + 2] = b;
      image.data[i + 3] = Math.max(0, Math.min(1, (n * 0.8 + 0.45) * v)) * alpha;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/**
 * Mist lying low over water or a lawn (world-core weather): five soft elliptical banks in the
 * band from y to y + h, drifting slowly sideways; `rgb` is the mist's colour as "r,g,b".
 */
export function drawMist(
  g: CanvasRenderingContext2D,
  w: number,
  y: number,
  h: number,
  t: number,
  amount: number,
  seed: number,
  rgb = "150,185,200",
): void {
  if (amount < 0.02 || h <= 0) return;
  const rng = createRng(seed);
  for (let k = 0; k < 5; k++) {
    const speed = 4 + rng() * 6;
    const span = w * (0.35 + rng() * 0.3);
    const cx = ((rng() * (w + span) + t * speed) % (w + span)) - span / 2;
    const cy = y + h * (0.3 + rng() * 0.5);
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, span / 2);
    grad.addColorStop(0, `rgba(${rgb},${(0.24 * amount).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.save();
    g.translate(cx, cy);
    g.scale(1, (h * 0.5) / Math.max(1, span / 2));
    g.translate(-cx, -cy);
    g.fillStyle = grad;
    g.fillRect(cx - span / 2, cy - span / 2, span, span);
    g.restore();
  }
}
