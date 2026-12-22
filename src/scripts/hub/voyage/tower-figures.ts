// Each story's figure (pure except drawFigures): etched into its glass vane, and drawn by lit windows across
// the two broad towers. Stories without a figure of their own take the wave.

/** A figure as strokes on a grid of window columns and storeys, origin at its top left. */
type Stroke = readonly number[];
export const FIGURE_COLUMNS = 21;
export const FIGURE_ROWS = 27;

const arc = (cx: number, cy: number, r: number, from: number, to: number, steps = 18): number[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  }).flat();

const WAVE = 2;
/** Order of the etchings and of the window figures: snow crystal, moon over rails, wave, doorway, bow, spire. */
const FIGURE_OF: Readonly<Record<string, number>> = { lodge: 0, tsukinomi: 1, kusabi: 3, hizumi: 4, ruin: 5 };
export const FIGURES = 6;
export const figureIndex = (slug: string): number => FIGURE_OF[slug] ?? WAVE;

const STROKES: readonly (readonly Stroke[])[] = [
  [
    [10, 2, 10, 24], [1, 8, 19, 18], [1, 18, 19, 8], [7, 3, 10, 7, 13, 3], [7, 23, 10, 19, 13, 23],
    [1, 12, 5, 10, 5, 6], [19, 12, 15, 10, 15, 6], [1, 14, 5, 16, 5, 20], [19, 14, 15, 16, 15, 20],
  ],
  [arc(9.5, 7.5, 7, 0.75, 5.5), arc(13, 6.5, 5.6, 1.35, 4.9), [8, 16, 2, 26], [12, 16, 18, 26], [7, 18, 13, 18], [6, 20, 14, 20], [5, 22, 15, 22], [3, 25, 17, 25]],
  [
    [0, 20, 3, 16, 6, 10, 9, 6, 13, 4, 17, 6, 19, 9, 18, 12, 15, 12, 14, 10, 16, 9], [0, 23, 4, 21, 8, 16, 11, 14, 13, 17, 16, 20, 20, 20],
    [0, 26, 3, 25, 6, 26, 9, 25, 12, 26, 15, 25, 18, 26, 20, 25],
  ],
  // A pointed stone arch under a steep gable with its finial, the door standing ajar.
  [[1, 12, 10, 3, 19, 12], [10, 0, 10, 3], [9, 1, 11, 1], [3, 12, 3, 25], [17, 12, 17, 25], [6, 25, 6, 15, 8, 11, 10, 9, 12, 11, 14, 15, 14, 25], [10, 10, 10, 25], [11, 13, 12, 14, 12, 26], [1, 26, 19, 26]],
  [[10, 1, 10, 21], [10, 6, 5, 9, 2, 15, 1, 20], [10, 6, 15, 9, 18, 15, 19, 20], [5, 13, 15, 13], [1, 22, 4, 21, 7, 22, 10, 21, 13, 22, 16, 21, 19, 22], [3, 25, 6, 24, 10, 25, 14, 24, 17, 25]],
  [[10, 0, 10, 25], [10, 4, 7, 25], [10, 4, 13, 25], [4, 13, 4, 25], [16, 10, 16, 25], [1, 18, 1, 25], [19, 16, 19, 25], [2, 19, 5, 18, 15, 18, 18, 19, 15, 21, 5, 21, 2, 19], [0, 26, 20, 26]],
];

/** The windows a figure lights, row by row from its top: 1 where a stroke passes. */
export function windowFigure(index: number): Uint8Array {
  const out = new Uint8Array(FIGURE_COLUMNS * FIGURE_ROWS);
  const mark = (x: number, y: number) => {
    const [c, r] = [Math.round(x), Math.round(y)];
    if (c >= 0 && c < FIGURE_COLUMNS && r >= 0 && r < FIGURE_ROWS) out[r * FIGURE_COLUMNS + c] = 1;
  };
  for (const stroke of STROKES[index] ?? STROKES[WAVE]) {
    for (let i = 0; i + 3 < stroke.length; i += 2) {
      const [x0, y0, x1, y1] = stroke.slice(i, i + 4);
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2));
      for (let k = 0; k <= steps; k += 1) mark(x0 + ((x1 - x0) * k) / steps, y0 + ((y1 - y0) * k) / steps);
    }
  }
  return out;
}

/** All window figures as the layers of one picture, bottom row first as the GPU wants it. */
export function windowFigures(): Uint8Array {
  const size = FIGURE_COLUMNS * FIGURE_ROWS;
  const out = new Uint8Array(size * 4 * FIGURES);
  for (let f = 0; f < FIGURES; f += 1) {
    const cells = windowFigure(f);
    for (let r = 0; r < FIGURE_ROWS; r += 1) {
      for (let c = 0; c < FIGURE_COLUMNS; c += 1) {
        const at = (f * size + (FIGURE_ROWS - 1 - r) * FIGURE_COLUMNS + c) * 4;
        out[at] = cells[r * FIGURE_COLUMNS + c] * 255;
        out[at + 3] = 255;
      }
    }
  }
  return out;
}

/* ------------------------------------------------------------------ etchings */

type Pen = OffscreenCanvasRenderingContext2D;
export const ETCH_W = 160;
export const ETCH_H = 384;

const path = (g: Pen, ...p: number[]) => {
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
};
const curve = (g: Pen, x: number, y: number, ...c: number[]) => {
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < c.length; i += 6) g.bezierCurveTo(c[i], c[i + 1], c[i + 2], c[i + 3], c[i + 4], c[i + 5]);
  g.stroke();
};
const ripple = (g: Pen, half: number, y: number, bend: number, step: number) => {
  g.beginPath();
  for (let x = -half; x <= half; x += 4) g.lineTo(x, y + Math.sin(x * step + y) * bend);
  g.stroke();
};
const arch = (g: Pen, w: number, top: number, spring: number, foot: number) => {
  const pull = spring - (spring - top) * 0.72;
  g.beginPath();
  g.moveTo(-w, foot);
  g.lineTo(-w, spring);
  g.quadraticCurveTo(-w, pull, 0, top);
  g.quadraticCurveTo(w, pull, w, spring);
  g.lineTo(w, foot);
  g.stroke();
};

const ETCH: readonly ((g: Pen) => void)[] = [
  (g) => {
    for (let i = 0; i < 6; i += 1) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      path(g, 0, 0, 0, -62);
      for (const [y, l] of [[-20, 12], [-36, 17], [-50, 9]]) path(g, -l, y - l * 0.62, 0, y, l, y - l * 0.62);
      g.restore();
    }
    path(g, ...Array.from({ length: 7 }, (_, i) => [Math.sin((i * Math.PI) / 3) * 13, -Math.cos((i * Math.PI) / 3) * 13]).flat());
  },
  (g) => {
    path(g, ...arc(0, -34, 34, 0.9, 5.6, 40));
    path(g, ...arc(13, -40, 26, 1.12, 5.35, 40));
    path(g, -14, 24, -52, 96);
    path(g, 14, 24, 52, 96);
    for (let i = 0; i < 7; i += 1) {
      const t = (i / 6) ** 1.5;
      path(g, -19 - 40 * t, 28 + 64 * t, 19 + 40 * t, 28 + 64 * t);
    }
  },
  (g) => {
    curve(g, -60, 44, -40, -30, 0, -66, 40, -44, 60, -30, 54, -4, 34, -6, 20, -8, 20, -24, 32, -25);
    curve(g, -60, 62, -30, 0, 0, -18, 14, 10, 24, 34, 44, 40, 62, 34);
    ripple(g, 60, 64, 5, 0.1);
    ripple(g, 60, 82, 5, 0.1);
  },
  (g) => {
    path(g, -56, -6, 0, -78, 56, -6);
    path(g, -44, -6, 0, -62, 44, -6);
    path(g, 0, -78, 0, -106);
    path(g, -6, -91, 6, -91);
    path(g, -42, -6, -42, 80);
    path(g, 42, -6, 42, 80);
    arch(g, 31, -34, 10, 80);
    arch(g, 23, -22, 14, 80);
    path(g, 5, -20, 15, -6, 15, 88, 5, 80, 5, -20);
    path(g, -52, 80, 52, 80);
    path(g, -60, 89, 60, 89);
  },
  (g) => {
    path(g, 0, -64, 0, 40);
    curve(g, 0, -30, -30, -14, -50, 8, -56, 40);
    curve(g, 0, -30, 30, -14, 50, 8, 56, 40);
    path(g, -30, 2, 30, 2);
    for (const [half, y] of [[58, 52], [44, 66], [28, 80]]) ripple(g, half, y, 4, 0.17);
  },
  (g) => {
    path(g, 0, -100, 0, -62);
    path(g, -14, 78, 0, -62, 14, 78);
    for (const [x, y] of [[-30, -4], [30, -20], [-46, 26], [46, 12]]) {
      path(g, x, y - 16, x, y);
      path(g, x - 7, 78, x, y, x + 7, 78);
    }
    path(g, ...Array.from({ length: 41 }, (_, i) => [Math.cos((i * Math.PI) / 20) * 58, 30 + Math.sin((i * Math.PI) / 20) * 13]).flat());
    path(g, -62, 78, 62, 78);
  },
];

/** The etchings, one layer at a time, bottom row first: red holds the lines, green their glow. Each takes a few hundredths of a second. */
export function* drawFigures(): Generator<Uint8Array, void> {
  const g = new OffscreenCanvas(ETCH_W, ETCH_H).getContext("2d", { willReadFrequently: true });
  if (!g) return;
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = "#fff";
  const take = (blur: number, width: number, draw: (g: Pen) => void) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, ETCH_W, ETCH_H);
    g.filter = blur > 0 ? `blur(${blur}px)` : "none";
    g.lineWidth = width;
    g.translate(ETCH_W / 2, ETCH_H * 0.47);
    g.scale(0.95, 0.95);
    draw(g);
    return g.getImageData(0, 0, ETCH_W, ETCH_H).data;
  };
  for (const draw of ETCH) {
    const lines = take(0.5, 3.2, draw);
    const glow = take(8, 9, draw);
    const out = new Uint8Array(ETCH_W * ETCH_H * 4);
    for (let y = 0; y < ETCH_H; y += 1) {
      for (let x = 0; x < ETCH_W; x += 1) {
        const from = (y * ETCH_W + x) * 4 + 3;
        const to = ((ETCH_H - 1 - y) * ETCH_W + x) * 4;
        out[to] = lines[from];
        out[to + 1] = Math.min(255, glow[from] * 1.3);
        out[to + 3] = 255;
      }
    }
    yield out;
  }
}
