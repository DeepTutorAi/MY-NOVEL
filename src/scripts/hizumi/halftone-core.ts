// Halftone: a newspaper photograph is dots on a 45° screen, each dot's size set by the darkness
// under it. Pure, so the dot maths can be tested without a canvas.

export interface Dot {
  x: number;
  y: number;
  r: number;
}

/** Reads the luminance (0 black … 1 white) at a point of an RGBA buffer. */
export type Sampler = (x: number, y: number) => number;

export function samplerFor(data: Uint8ClampedArray, width: number, height: number): Sampler {
  return (x, y) => {
    const ix = Math.min(width - 1, Math.max(0, Math.round(x)));
    const iy = Math.min(height - 1, Math.max(0, Math.round(y)));
    const i = (iy * width + ix) * 4;
    return (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  };
}

/** Dot radius for a luminance on a screen of the given pitch: area grows with darkness. */
export function dotRadius(luminance: number, pitch: number): number {
  const dark = Math.min(1, Math.max(0, 1 - luminance));
  // At full black neighbouring dots just touch along the diagonal (0.71 × pitch).
  return Math.sqrt(dark) * pitch * 0.71;
}

/**
 * The dots covering a width × height area, on a screen of `pitch` turned by `angle` radians,
 * sorted top to bottom so a press run can print them in order.
 * `sample` takes coordinates in the area's own pixels.
 */
export function screenDots(width: number, height: number, pitch: number, sample: Sampler, angle = Math.PI / 4): Dot[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const reach = Math.hypot(width, height);
  const cx = width / 2;
  const cy = height / 2;
  const dots: Dot[] = [];
  const steps = Math.ceil(reach / pitch / 2) + 1;
  for (let j = -steps; j <= steps; j += 1) {
    for (let i = -steps; i <= steps; i += 1) {
      const u = i * pitch;
      const v = j * pitch;
      const x = cx + u * cos - v * sin;
      const y = cy + u * sin + v * cos;
      if (x < -pitch || y < -pitch || x > width + pitch || y > height + pitch) continue;
      const r = dotRadius(sample(x, y), pitch);
      if (r > 0.15) dots.push({ x, y, r });
    }
  }
  return dots.sort((a, b) => a.y - b.y);
}
