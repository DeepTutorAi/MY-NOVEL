// Small numeric helpers of the silk scene, shared by the worker that builds the forms and the page.

export const TAU = Math.PI * 2;

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** 0..1, the same for the same numbers on every machine. */
export const hash = (n: number, k = 0) => {
  let h = Math.imul(n + 1, 374761393) ^ Math.imul(k + 11, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const gauss = (n: number, k: number) => (hash(n, k) + hash(n, k + 50) + hash(n, k + 90) - 1.5) * 1.15;

/** Smooth noise in -1..1. */
export const noise1 = (x: number, k = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  return mix(hash(i, k), hash(i + 1, k), f * f * (3 - 2 * f)) * 2 - 1;
};
export const noise2 = (x: number, y: number, k = 0) => {
  const j = Math.floor(y);
  const f = y - j;
  return mix(noise1(x, k + j * 17), noise1(x, k + (j + 1) * 17), f * f * (3 - 2 * f));
};

/** A smooth curve through points; `at` are the places of the points along it. Writes x and y. */
export function curve(points: readonly (readonly [number, number])[], at: readonly number[]): (t: number, out: number[]) => void {
  const n = points.length - 1;
  const slope = points.map((_, i) => {
    const a = Math.max(0, i - 1);
    const b = Math.min(n, i + 1);
    return [(points[b][0] - points[a][0]) / (at[b] - at[a]), (points[b][1] - points[a][1]) / (at[b] - at[a])];
  });
  return (t, out) => {
    let i = 0;
    while (i < n - 1 && t > at[i + 1]) i += 1;
    const h = at[i + 1] - at[i];
    const f = clamp((t - at[i]) / h, 0, 1.4);
    const f2 = f * f;
    const f3 = f2 * f;
    for (let k = 0; k < 2; k += 1) {
      out[k] = (2 * f3 - 3 * f2 + 1) * points[i][k] + (f3 - 2 * f2 + f) * h * slope[i][k] + (3 * f2 - 2 * f3) * points[i + 1][k] + (f3 - f2) * h * slope[i + 1][k];
    }
  };
}

/** A profile through [place, value] pairs, eased between them. */
export const profile = (knots: readonly (readonly [number, number])[]) => (s: number) => {
  let i = 0;
  while (i < knots.length - 2 && s > knots[i + 1][0]) i += 1;
  return mix(knots[i][1], knots[i + 1][1], smooth(knots[i][0], knots[i + 1][0], s));
};
