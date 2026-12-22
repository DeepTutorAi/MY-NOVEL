// The breath on the lift's pane (pure): where it gathers, what the reader's hand wipes away, and the drops
// that stand and run on it. Positions in css pixels of the window, y down. The picture of it is the GPU's.

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const DROPS = 460;
const STROKES = 160;
const FLOATS = 4;
/** A finger's width on the pane, as half of it, and how much of the breath one pass takes. */
const FINGER = 15;
/** The hand wipes narrower and lighter the faster it goes, in css pixels a second. */
const SWIFT = 2600;
const RUN_FROM = 3.6;
/** Seconds between two drops that gather by themselves: in dry weather and in rain. */
const GATHER_S = 9;
const GATHER_RAIN_S = 0.9;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** How much breath stands on the pane at a place, before the hour adds its share: thick in the gutters and low down, next to nothing in the middle. */
export function breathAt(x: number, y: number, w: number, h: number, gutter: number): number {
  const side = Math.min(x, w - x);
  const edge = smooth(gutter * 1.12, gutter * 0.08, side);
  const low = smooth(0.35, 1.02, y / h);
  return edge * (0.1 + 0.98 * low) + 0.055 * low;
}

/** The same as a small picture, bottom row first: breath in red, a fixed grain in green. */
export function breathPicture(columns: number, rows: number, w: number, h: number, gutter: number, rng: () => number): Uint8Array {
  const grain = Float32Array.from({ length: (columns + 1) * (rows + 1) }, () => rng());
  const coarse = (x: number, y: number, step: number) => {
    const [i, j] = [Math.floor(x / step), Math.floor(y / step)];
    const [u, v] = [smooth(0, 1, x / step - i), smooth(0, 1, y / step - j)];
    const at = (a: number, b: number) => grain[((j + b) % rows) * columns + ((i + a) % columns)];
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  };
  const out = new Uint8Array(columns * rows * 4);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < columns; c += 1) {
      const at = ((rows - 1 - r) * columns + c) * 4;
      out[at] = 255 * clamp01(breathAt(((c + 0.5) / columns) * w, ((r + 0.5) / rows) * h, w, h, gutter));
      out[at + 1] = 255 * (0.5 * coarse(c, r, 23) + 0.32 * coarse(c, r, 11) + 0.18 * coarse(c, r, 5));
      out[at + 3] = 255;
    }
  }
  return out;
}

export interface Pane {
  /** Drops to draw: x, y, radius, how far drawn out. */
  readonly drops: Float32Array;
  readonly dropCount: number;
  /** Strokes that took breath away since the last clear(): ends, half width, strength. */
  readonly strokes: Float32Array;
  readonly strokeCount: number;
  clear(): void;
  /** A new window; `open` are the places between the page's panels where rain is worth drawing. */
  resize(w: number, h: number, gutter: number, open: readonly Rect[]): void;
  /** The hand is here now, `dt` seconds after it was at its last place. */
  hand(x: number, y: number, dt: number): void;
  lift(): void;
  /** `breath` is the hour's share of breath, `rain` 0 to 1. True while something on the pane moves. */
  step(dt: number, breath: number, rain: number): boolean;
  /** Drops running now. */
  readonly running: number;
}

export function createPane(rng: () => number): Pane {
  const x = new Float32Array(DROPS);
  const y = new Float32Array(DROPS);
  const r = new Float32Array(DROPS);
  const speed = new Float32Array(DROPS);
  /** Seconds a standing drop has left; a running one has its own end. */
  const life = new Float32Array(DROPS);
  const trail = new Float32Array(DROPS);
  const drops = new Float32Array(DROPS * FLOATS);
  const strokes = new Float32Array(STROKES * 8);
  let next = 0;
  let shown = 0;
  let strokeCount = 0;
  let running = 0;
  let w = 1;
  let h = 1;
  let gutter = 1;
  let open: readonly Rect[] = [];
  let gather = 3;
  let splash = 0;
  let last: { x: number; y: number } | null = null;

  const put = (px: number, py: number, radius: number, seconds: number, v = 0) => {
    // A full pane gives up its oldest standing drop.
    for (let i = 0; i < DROPS; i += 1) {
      next = (next + 1) % DROPS;
      if (r[next] <= 0 || speed[next] === 0) break;
    }
    x[next] = px;
    y[next] = py;
    r[next] = radius;
    life[next] = seconds;
    speed[next] = v;
    trail[next] = 0;
    return next;
  };
  const stroke = (x0: number, y0: number, x1: number, y1: number, half: number, strength: number) => {
    if (strokeCount >= STROKES) return;
    strokes.set([x0, y0, x1, y1, half, strength, 0, 0], strokeCount * 8);
    strokeCount += 1;
  };
  const sweep = (px: number, py: number, reach: number, spare = -1): number => {
    let taken = 0;
    for (let i = 0; i < DROPS; i += 1) {
      if (r[i] <= 0 || i === spare || speed[i] > 0) continue;
      const dx = x[i] - px;
      const dy = y[i] - py;
      if (dx * dx + dy * dy > (reach + r[i] * 0.6) ** 2) continue;
      taken += r[i] ** 3;
      r[i] = 0;
    }
    return taken;
  };
  const run = (i: number) => {
    speed[i] = 14 + 22 * rng();
    life[i] = Infinity;
  };
  const seed = () => {
    r.fill(0);
    for (let i = 0; i < 900; i += 1) {
      const [px, py] = [rng() * w, rng() * h];
      if (rng() < breathAt(px, py, w, h, gutter) * 0.42) put(px, py, 1.1 + 1.9 * rng() ** 2.4, 20 + 60 * rng());
    }
  };
  /** A place in the open to put rain on, or null this time. */
  const openPlace = (): [number, number] | null => {
    if (rng() < 0.6 || open.length === 0) return [(rng() < 0.5 ? rng() : 1 - rng()) < 0.5 ? rng() * gutter : w - rng() * gutter, rng() * h];
    const box = open[Math.floor(rng() * open.length)];
    return box.w > 0 && box.h > 0 ? [box.x + rng() * box.w, box.y + rng() * box.h] : null;
  };

  return {
    drops,
    strokes,
    get dropCount() {
      return shown;
    },
    get strokeCount() {
      return strokeCount;
    },
    get running() {
      return running;
    },
    clear() {
      strokeCount = 0;
    },
    resize(width, height, side, places) {
      open = places;
      if (width === w && height === h && side === gutter) return;
      [w, h, gutter] = [Math.max(1, width), Math.max(1, height), Math.max(1, side)];
      last = null;
      seed();
    },
    hand(px, py, dt) {
      const from = last;
      last = { x: px, y: py };
      if (!from) return;
      const length = Math.hypot(px - from.x, py - from.y);
      if (length < 1.5) {
        last = from;
        return;
      }
      if (length > 420) return;
      const swift = clamp01(length / Math.max(dt, 0.004) / SWIFT);
      const half = FINGER * (1 - 0.42 * swift);
      stroke(from.x, from.y, px, py, half, 0.96 - 0.4 * swift);
      const [nx, ny] = [-(py - from.y) / length, (px - from.x) / length];
      const steps = Math.ceil(length / 7);
      for (let i = 0; i < steps; i += 1) {
        const u = (i + rng()) / steps;
        const [cx, cy] = [from.x + (px - from.x) * u, from.y + (py - from.y) * u];
        sweep(cx, cy, half * 0.9);
        for (const side of [-1, 1]) {
          // The water has to go somewhere: it stands as beads along both sides.
          const reach = half + 3 + rng() * 5;
          const [bx, by] = [cx + nx * side * reach, cy + ny * side * reach];
          if (rng() > 0.62 || rng() > breathAt(bx, by, w, h, gutter) * 2.2) continue;
          const i0 = put(bx, by, 1.1 + 2.9 * rng() ** 2.3, 16 + 22 * rng());
          if (r[i0] > 3 && ny * side > -0.2 && rng() < 0.4) life[i0] = -(0.5 + 3 * rng()); // soon too heavy to stay
        }
      }
    },
    lift() {
      last = null;
    },
    step(dt, breath, rain) {
      gather -= dt * (0.35 + breath);
      if (gather <= 0) {
        gather = (rain > 0.05 ? GATHER_RAIN_S / rain : GATHER_S) * (0.5 + rng());
        const place = rain > 0.05 ? openPlace() : [rng() < 0.5 ? rng() * gutter : w - rng() * gutter, (0.25 + 0.5 * rng()) * h];
        if (place && (rain > 0.05 || rng() < breathAt(place[0], place[1], w, h, gutter) * 2)) run(put(place[0], place[1], RUN_FROM + 1.9 * rng(), Infinity));
      }
      for (splash += dt * 26 * rain; splash >= 1; splash -= 1) {
        const place = openPlace();
        if (place) put(place[0], place[1], 0.9 + 1.7 * rng() ** 2, 2.5 + 5 * rng());
      }
      running = 0;
      shown = 0;
      let standing = false;
      for (let i = 0; i < DROPS; i += 1) {
        if (r[i] <= 0) continue;
        let stretch = 1.04;
        if (speed[i] > 0) {
          running += 1;
          // It sticks and slips, wanders a little, and thins out as it leaves its trail.
          const pull = 26 + 34 * (r[i] - 2);
          speed[i] = Math.max(4, speed[i] + (pull * (0.35 + 1.5 * rng() ** 2) - speed[i]) * Math.min(1, dt * 5));
          const y0 = y[i];
          const x0 = x[i];
          y[i] += speed[i] * dt;
          x[i] += (rng() - 0.5) * speed[i] * dt * 0.22;
          stroke(x0, y0, x[i], y[i], r[i] * 0.8, Math.min(1, 9 * dt + 0.35));
          r[i] = Math.min(6.4, Math.cbrt(r[i] ** 3 + sweep(x[i], y[i], r[i], i) * 0.7) - speed[i] * dt * 0.0062);
          trail[i] += speed[i] * dt;
          if (trail[i] > 11 + 22 * rng()) {
            trail[i] = 0;
            const bead = put(x[i] + (rng() - 0.5) * 1.6, y[i] - r[i] * 2.2, 0.8 + 0.9 * rng(), 7 + 9 * rng());
            if (bead === i) continue;
          }
          stretch = 1.12 + Math.min(0.5, speed[i] / 220);
          if (r[i] < 2.1 || y[i] > h + 12) {
            speed[i] = 0;
            life[i] = y[i] > h ? 0.01 : 9;
          }
        } else if (life[i] < 0) {
          life[i] += dt;
          if (life[i] >= 0) run(i);
        } else {
          life[i] -= dt;
          standing = true;
          if (life[i] <= 0) {
            r[i] = 0;
            continue;
          }
        }
        // A drop that dries shrinks at the last.
        const size = speed[i] > 0 || life[i] < 0 ? r[i] : r[i] * smooth(0, 2.4, life[i]);
        drops[shown * FLOATS] = x[i];
        drops[shown * FLOATS + 1] = y[i];
        drops[shown * FLOATS + 2] = size;
        drops[shown * FLOATS + 3] = stretch;
        shown += 1;
      }
      // Breath keeps settling in new beads where nothing disturbs it.
      if (standing && rng() < dt * 5 * breath) {
        const [px, py] = [rng() < 0.5 ? rng() * gutter : w - rng() * gutter, rng() * h];
        if (rng() < breathAt(px, py, w, h, gutter)) put(px, py, 1 + 1.6 * rng() ** 2, 26 + 50 * rng());
      }
      return running > 0;
    },
  };
}
