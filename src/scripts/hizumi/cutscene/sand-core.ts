// Chladni figures of a square plate free at its edges: the maths of act III's sand (act3-sand.ts).

/** Mode pairs (n, m), low to high. */
export const MODES: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 3],
  [1, 4],
  [3, 4],
  [2, 5],
  [3, 5],
  [4, 5],
];

/** Plate displacement at (x, y) in 0..1 for mode (n, m); zero on the still (nodal) lines. */
export function chladni(n: number, m: number, x: number, y: number): number {
  const p = Math.PI;
  return Math.cos(n * p * x) * Math.cos(m * p * y) - Math.cos(m * p * x) * Math.cos(n * p * y);
}

/** Gradient of chladni() at (x, y). */
export function chladniGradient(n: number, m: number, x: number, y: number): [number, number] {
  const p = Math.PI;
  const gx = -n * p * Math.sin(n * p * x) * Math.cos(m * p * y) + m * p * Math.sin(m * p * x) * Math.cos(n * p * y);
  const gy = -m * p * Math.cos(n * p * x) * Math.sin(m * p * y) + n * p * Math.cos(m * p * x) * Math.sin(n * p * y);
  return [gx, gy];
}
