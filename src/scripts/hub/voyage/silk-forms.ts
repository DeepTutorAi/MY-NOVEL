// The forms of the silk scene (pure): every form gives each strand POINTS points in window px at the
// scroll position the form belongs to. A strand keeps its side of the page, its lock and its place in
// the lock through all forms, so one form can turn into the next. Runs in silk-worker.ts.

import { clamp, curve, gauss, hash, mix, noise1, noise2, profile, smooth, TAU } from "./silk-math";
import { CLOTH, clothEdges, fromBottom, GUIDE_POINTS, LOCK, LOCKS, moonOf, packLight, POINTS, STRANDS, THREAD_LOCK, WOVEN, type BuiltForm, type FormLayout } from "./silk-shape";

const SIDE = LOCK * LOCKS;

/** x, y, z towards the reader, light, tone from -1 deep gold to 1 pearl. */
type Point = number[];
type Strand = (t: number, o: Point) => void;
type Maker = (L: FormLayout, side: number, l: number, j: number) => Strand;

/** How the shader patterns a strand along its length: plain, in scales, woven. */
const WEAVE = { plain: 0, scales: 1, cloth: 2 } as const;

/** Size of a figure against the author's screen. */
const unit = ({ gutter, h }: FormLayout) => clamp(Math.min(gutter / 228, h / 730), 0.7, 2);

/* ------------------------------------------------------------------ shared pieces, in px of the left gutter */

/** A quiet curtain far behind a figure, falling through the whole gutter. */
function veil(L: FormLayout, u: number, k: number, light = 0.26): Strand {
  const { gutter: G, h: H } = L;
  return (t, o) => {
    const th = TAU * (2.2 * u + k * 0.37) + 1.4 * Math.sin(t * 2.4 + k * 2);
    o[0] = G * (0.08 + 0.8 * u) + G * 0.1 * Math.sin(th) + 10 * Math.sin(t * 3 + k * 1.7);
    o[1] = -90 + (H + 180) * t;
    o[2] = -210 + 60 * Math.cos(th);
    o[3] = light * smooth(0, 0.12, t) * (1 - smooth(0.6, 1, t));
  };
}

/* ------------------------------------------------------------------ 0: curtains from the zenith */

const WHIRL_TILT = 0.105;

const curtain: Maker = (L, side, l, j) => {
  const { gutter: G, h: H, w: W } = L;
  const zx = W * 0.5 - 6;
  const id = l * LOCK + j;
  if (l >= THREAD_LOCK) {
    // The thread under the title: a thin fall, a small whirl where it lands, and two thin rings around it.
    const u = ((l - THREAD_LOCK) * LOCK + j) / (4 * LOCK) - 0.5;
    const v = side ? -u : u;
    const ring = l >= 30 ? (l === 30 ? 104 : 176) : 0;
    const turn = ring ? Math.PI * (side + (j + 0.5) / LOCK) : Math.PI * side + 1.5 * hash(id, 3);
    const reach = ring ? ring * (1 + 0.012 * gauss(id, 5)) : 24 + 300 * hash(id, 4) ** 1.7;
    return (t, o) => {
      const f = clamp(t / 0.66);
      if (t < 0.66) {
        const twist = 3.2 * f + 0.8;
        o[0] = zx + 6 + (6 + 34 * Math.sin(Math.PI * f ** 0.7) * (1 - 0.6 * f)) * v * Math.cos(twist);
        o[1] = -70 + (L.poolTop + 70) * f;
        o[2] = -80 + 60 * v * Math.sin(twist);
        o[3] = (ring ? 0.2 : 0.42) * smooth(0, 0.2, f);
        return;
      }
      const s = (t - 0.66) / 0.34;
      const a = turn + s * (ring ? 1.5 : 3.4);
      const r = ring ? reach * smooth(0, 0.3, s) : s ** 1.1 * reach;
      o[0] = W * 0.5 + r * Math.cos(a);
      o[1] = L.poolTop + r * Math.sin(a) * WHIRL_TILT;
      o[2] = -40 + r * Math.sin(a) * 0.3;
      o[3] = ring ? 0.34 * smooth(0.25, 0.4, s) * (1 - smooth(0.8, 1, s)) : 0.95 * (1 - s) ** 1.4;
    };
  }
  const sheet = l < 13 ? 0 : l < 24 ? 1 : 2;
  const n = [13, 11, 4][sheet];
  const u = ((l - [0, 13, 24][sheet]) * LOCK + j + 0.5) / (n * LOCK);
  const x0 = [0.02, 0.3, -0.25][sheet] * G;
  const w0 = [0.76, 0.78, 1.6][sheet] * G;
  const nf = [2.6, 2.1, 1.7][sheet];
  const z0 = [30, -60, -300][sheet];
  const light = [0.72, 0.5, 0.3][sheet];
  const len = H * (1.12 + 0.12 * hash(id, 1) + (sheet === 1 ? -0.05 : 0.1));
  return (t, o) => {
    const open = 0.16 + 0.84 * smooth(0.16, 0.95, t);
    const th = TAU * (nf * u + sheet * 0.31) + 1.5 * Math.sin(t * 2.6 + sheet * 1.9 + u * 1.3) - 1.1 * t;
    const deep = [27, 25, 34][sheet] * open * (G / 228);
    const lean = G * 0.09 * Math.sin(t * 3.1 + sheet * 2.2 + 0.6);
    const gx = x0 + w0 * (0.5 + (u - 0.5) * open) + deep * Math.sin(th) + deep * 0.35 * Math.sin(2 * th + 1.1 + t * 2) + lean;
    const along = 1 - (1 - clamp(t / 0.4)) ** 2.3;
    o[0] = mix(zx + (u - 0.5) * 26, gx, along);
    o[1] = -18 + 30 * (u - 0.4) * Math.sin(Math.PI * along) + len * t ** 1.75 + 12 * Math.sin(th) * open;
    // The cloth also swings towards the reader and back: where it turns, a band of light runs across it.
    o[2] = mix(-500, z0, along) + deep * 1.5 * Math.cos(th) + 44 * Math.sin(t * 10.5 + u * 5.5 + sheet * 2.1 + 0.7) * smooth(0.22, 0.45, t);
    o[3] = light * (0.1 + 0.4 * smooth(0.04, 0.3, t) + 0.5 * smooth(0.25, 0.6, t)) * (1 - 0.75 * smooth(0.62, 1, t));
  };
};

/* ------------------------------------------------------------------ 1: two arms of light winding into the pool */

const pool: Maker = (L, side, l, j) => {
  const { w: W, gutter: G, pool: yc } = L;
  const id = side * SIDE + l * LOCK + j;
  const tilt = 0.09;
  if (l >= THREAD_LOCK) {
    const u = ((l - THREAD_LOCK) * LOCK + j) / (4 * LOCK) - 0.5;
    const v = side ? -u : u;
    const turn = Math.PI * (side + (j + 0.5) / LOCK);
    const reach = 26 + 26 * (l - THREAD_LOCK) + 10 * hash(id, 4);
    const light = 0.4 + 0.6 * hash(id, 5);
    return (t, o) => {
      const f = clamp(t / 0.55);
      if (t < 0.55) {
        o[0] = W * 0.5 + (5 + 26 * (1 - f)) * v * Math.cos(3 * f + 0.4) * 2;
        o[1] = -90 + (yc + 90) * f;
        o[2] = -60 + 40 * v * Math.sin(3 * f);
        o[3] = 0.45 * smooth(0, 0.3, f);
        return;
      }
      const s = (t - 0.55) / 0.45;
      const a = turn + s * 4.4;
      o[0] = W * 0.5 + s * reach * Math.cos(a);
      o[1] = yc + s * reach * Math.sin(a) * tilt;
      o[2] = s * reach * Math.sin(a) * 0.4;
      o[3] = 0.6 * (1 - s) * light;
    };
  }
  const u = (l * LOCK + j + 0.5) / (THREAD_LOCK * LOCK);
  const v = u * 2 - 1;
  const fallEnd = 0.3;
  const reach = W * 0.5 - G * 0.46;
  const stop = 0.62 + 0.38 * hash(id, 6) ** 0.7;
  const h = side ? -1 : 1;
  const fine = 0.45 + 0.55 * (1 - Math.abs(v)) ** 0.5;
  return (t, o) => {
    // The fall: a ribbon turning on itself.
    const f = t / fallEnd;
    const tw = 0.5 + 2.1 * f + v * 0.35;
    const rw = G * 0.3 * (1 - 0.35 * f) + 4;
    const fx = G * 0.46 + rw * v * Math.cos(tw) + 10 * Math.sin(f * 2.4);
    // The arm on the water.
    const s = clamp((t - fallEnd * 0.86) / (1 - fallEnd * 0.86));
    const g = s * stop;
    const a = Math.PI - g * (TAU * 1.18) + 0.1 * v;
    const r = reach * (1 - 0.93 * g) ** 1.22 * (1 + v * (0.18 - 0.05 * g));
    const lift = (11 * Math.sin(v * 8 + g * 9) + 6 * Math.sin(v * 17 - g * 6) + 12) * (1 - g) ** 1.3 + 1;
    const pz = r * Math.sin(a);
    const k = smooth(0.74, 1.18, f);
    // The right arm lies down on the water before it turns away from the reader.
    const m = side ? -smooth(0.02, 0.16, g) : 1;
    o[0] = mix(side ? W - fx : fx, W * 0.5 + r * Math.cos(a) * h, k);
    o[1] = mix(-90 + (yc + 78) * Math.min(f, 1.25), yc + pz * m * tilt - lift, k);
    o[2] = mix(rw * v * Math.sin(tw) * 1.6, pz * m * 0.42, k);
    o[3] = mix(0.6 * smooth(0, 0.25, f), 0.5 * (1 - smooth(stop * 0.7, stop, g)) * (0.6 + 0.5 * g) * fine, k);
  };
};

/* ------------------------------------------------------------------ 2: a snow crystal; a crescent over a line of rails */

const FROST = [
  [0.17, 0.12], [0.29, 0.25], [0.42, 0.37], [0.55, 0.33], [0.69, 0.23], [0.83, 0.12],
] as const;

const crystal: Maker = (L, _side, l, j) => {
  const { gutter: G, h: H } = L;
  const id = l * LOCK + j;
  if (l >= 29) return veil(L, ((l - 29) * LOCK + j) / (3 * LOCK), 1);
  // Three crystals: a great one, and two small ones further down.
  const which = l < 24 ? 0 : l < 27 ? 1 : 2;
  const R = Math.min(G * 0.45, H * 0.25) * [1, 0.4, 0.25][which];
  const cx = G * [0.5, 0.29, 0.73][which];
  const cy = H * [0.4, 0.76, 0.66][which];
  const arm = which ? j % 6 : l % 6;
  const group = which ? 0 : Math.floor(l / 6);
  const top = cy - R * Math.cos(0.28);
  const u = gauss(id, 1);
  const yaw = [0.42, -0.6, 0.75][which];
  const tip = [-0.28, 0.2, -0.35][which];
  const hang = cx - R * Math.sin(tip) * Math.sin(yaw);
  const size = which ? 0.6 : 1;
  const wide = 0.5 + 0.5 * hash(l, 2);
  const c = Math.cos((arm * Math.PI) / 3);
  const s = Math.sin((arm * Math.PI) / 3);
  const b = which ? (Math.floor(j / 6) % 11) + (hash(id, 9) < 0.18 ? 12 : 0) : Math.min(12, Math.floor(j / 5));
  const n1 = gauss(id, 3) * 0.95 * size;
  const n2 = gauss(id, 4) * 0.95 * size;
  const heart = j < 36;
  const rad = heart ? R * mix(0.03, 0.26, j / 36) : R * mix(0.01, 0.1, (j - 36) / 28);
  const thick = group < 3 ? gauss(id, 5) * 3 * size : heart ? (arm % 2 ? 6 : -6) : 0;
  const reach = 0.96 + 0.04 * hash(id, 6);
  const depth = [30, 100, -80][which];
  const bright = [1.15, 0.8, 0.65][which];
  return (t, o) => {
    if (t < 0.24) {
      // The threads give out before they reach it: nothing hangs on a string.
      const f = t / 0.24;
      const open = (1 - f) ** 1.6;
      const tw = f * 5 + l * 1.05;
      o[0] = hang + G * 0.17 * open * Math.cos(tw + u * 0.7) * wide + u * 0.6 + 7 * Math.sin(f * 4.4) * (1 - f);
      o[1] = -90 + (top + 90) * f;
      o[2] = G * 0.2 * open * Math.sin(tw + u);
      o[3] = (which ? 0.07 : 0.16) * smooth(0, 0.3, f) * (1 - smooth(0.25, which ? 0.6 : 0.8, f));
      return;
    }
    let p: number;
    let q: number;
    let w: number;
    if (t < 0.34) {
      p = u * 0.8 * size;
      q = -R * (1 - (t - 0.24) / 0.1);
      w = 0.07;
    } else {
      const f = (t - 0.34) / 0.66;
      let along: number;
      let off: number;
      if (group === 3) {
        // Plates of ice: hexagons one inside the other, at the heart and near every tip.
        const a = f * 6;
        const k = Math.floor(a) % 6;
        const g = a - Math.floor(a);
        const a0 = (k * Math.PI) / 3;
        const a1 = ((k + 1) * Math.PI) / 3;
        along = rad * mix(Math.cos(a0), Math.cos(a1), g) + (heart ? 0 : R * 0.88);
        off = rad * mix(Math.sin(a0), Math.sin(a1), g);
        w = 0.5 * smooth(0.02, 0.08, f);
      } else if (b >= 12) {
        along = R * f * reach;
        off = n1 * (1 - f);
        w = 0.8 + 1.1 * smooth(0.8, 1, f);
      } else {
        // Out along the arm, off along a branch, and for most strands off once more along a twig.
        const [rb, lb] = FROST[b % 6];
        const leave = [1, 0.42, 0.7][group];
        const twig = group === 0 ? 0 : lb * (1 - leave) * 0.8;
        const total = rb + lb * leave + twig;
        const d = f * total;
        const e = clamp(d - rb, 0, lb * leave);
        const g = Math.max(0, d - rb - lb * leave);
        along = R * (Math.min(d, rb) + e * 0.5 + g * (group === 1 ? 1 : -0.5)) + n1 * 0.5;
        off = (b < 6 ? 1 : -1) * R * (e * 0.866 + g * (group === 1 ? 0 : 0.866)) + n2 * (1 - 0.85 * smooth(rb, total, d));
        w = 0.42 + 0.95 * smooth(rb, total, d);
      }
      p = -(along * s + off * c);
      q = -(along * c - off * s);
    }
    // Tipped towards the reader and turned a little, so its depth shows.
    const z1 = q * Math.sin(tip) + thick * Math.cos(tip);
    o[0] = cx + p * Math.cos(yaw) + z1 * Math.sin(yaw);
    o[1] = cy + q * Math.cos(tip) - thick * Math.sin(tip);
    o[2] = -p * Math.sin(yaw) + z1 * Math.cos(yaw) + depth;
    o[3] = w * bright;
    o[4] = 0.75;
  };
};

const moon: Maker = (L, _side, l, j) => {
  const { gutter: G, h: H } = L;
  const id = l * LOCK + j + 9000;
  if (l >= 29) return veil(L, ((l - 29) * LOCK + j) / (3 * LOCK), 2, 0.2);
  const { x: cx, y: cy, r: R } = moonOf(L);
  // The line runs into the open night side of the moon and ends there.
  const hz = cy + R * 0.42;
  const vx = cx + R * 0.16;
  const at = (q: number) => vx + G * 0.62 * Math.max(0, 1 - q) ** 1.6 * q - G * 0.045 * q;
  const half = (q: number) => G * 0.37 * q ** 1.05;
  const yOf = (q: number) => hz + (H * 1.08 - hz) * q ** 0.92;
  if (l < 13) {
    // A crescent: strands from pole to pole, close to the lit edge, wound a little both ways round the tilted axis.
    const earth = l === 12;
    const u = earth ? 0 : (l * LOCK + j + 0.5) / (12 * LOCK);
    const lon = earth ? Math.PI / 2 : -(Math.PI / 2) + 0.86 * u ** 1.25;
    const twist = earth ? 0 : (l % 2 ? 1 : -1) * (0.1 + 0.1 * u);
    const tiltA = -0.42;
    const from = 0.03 + 0.05 * hash(id, 3);
    const light = earth ? (j % 16 === 0 ? 0.5 : 0) : 1.5 * (1 - u) ** 0.55 * (0.55 + 0.6 * hash(id, 4));
    const rr = R * (earth ? 1 + 0.018 * (Math.floor(j / 16) - 1.5) : 1 + 0.004 * gauss(id, 7));
    return (t, o) => {
      const place = (lat: number) => {
        const a = lon + twist * Math.sin(lat * 2);
        const x = rr * Math.cos(lat) * Math.sin(a);
        const y = -rr * Math.sin(lat);
        o[0] = cx + x * Math.cos(tiltA) - y * Math.sin(tiltA);
        o[1] = cy + x * Math.sin(tiltA) + y * Math.cos(tiltA);
        o[2] = rr * Math.cos(lat) * Math.cos(a) * 0.4;
      };
      if (t < 0.16) {
        const f = t / 0.16;
        place(Math.PI / 2);
        o[0] += (1 - f) ** 1.5 * G * 0.2 * (u - 0.3);
        o[1] = mix(-90, o[1], f);
        o[3] = 0.09 * smooth(0, 0.25, f) * (1 - smooth(0.2, 0.8, f));
        return;
      }
      const f = (t - 0.16) / 0.84;
      const lat = mix(Math.PI / 2, -Math.PI / 2, f);
      place(lat);
      o[3] = light * smooth(from, from + 0.12, f) * (1 - smooth(1 - from - 0.12, 1 - from, f)) * (earth ? 1 : 0.35 + 0.65 * Math.max(0, Math.cos(lat)) ** 0.6);
      o[4] = earth ? -0.2 : 0.9 - 0.8 * u;
    };
  }
  const start = cx + G * 0.34 * (hash(id, 1) - 0.5);
  const fall = (f: number, o: Point) => {
    o[0] = mix(start, at(0.004), f ** 1.6);
    o[1] = -90 + (hz + 90) * f;
    o[2] = -160;
    o[3] = 0;
  };
  if (l < 19) {
    // Two rails, coming out of the moon.
    const rail = l % 2 ? 1 : -1;
    const n1 = gauss(id, 2) * 2.1;
    const n2 = gauss(id, 3) * 1.2;
    return (t, o) => {
      if (t < 0.2) return fall(t / 0.2, o);
      const s = (t - 0.2) / 0.8;
      const q = 0.003 + s ** 1.8 * 1.05;
      o[0] = at(q) + rail * half(q) + n1 * q;
      o[1] = yOf(q) + n2 * q;
      o[2] = q * 110;
      o[3] = 0.5 * smooth(0.02, 0.3, s) * (1 - 0.7 * smooth(0.6, 1, q));
      o[4] = 0.5 * (1 - q);
    };
  }
  if (l < 26) {
    const row = (l - 19) * LOCK + j;
    const q = 1 / (1.05 + Math.floor(row / 13) * 0.27);
    const off = ((row % 13) - 6) * 0.62 * q + 0.35 * gauss(id, 4) * q;
    return (t, o) => {
      if (t < 0.2) return fall(t / 0.2, o);
      const s = (t - 0.2) / 0.8;
      if (s < 0.45) {
        const run = s / 0.45;
        const qq = q * run ** 1.9;
        o[0] = at(qq) - half(qq) * (1 + 0.22 * smooth(0.6, 1, run));
        o[1] = yOf(qq);
        o[2] = qq * 110;
        o[3] = 0.008;
        return;
      }
      const e = (s - 0.45) / 0.55;
      o[0] = at(q) + half(q) * mix(-1.22, 1.22, e);
      o[1] = yOf(q) + off;
      o[2] = q * 110;
      o[3] = 0.62 * smooth(0, 0.1, e) * (1 - smooth(0.9, 1, e)) * smooth(0.06, 0.3, q) * (1 - 0.5 * smooth(0.6, 1, q));
    };
  }
  // Moonlight lying on the line.
  const d = 0.05 + 0.75 * ((j + hash(l, 8)) / LOCK);
  const wide = half(d) * 1.5 * (0.4 + 0.6 * hash(id, 9));
  const dir = l % 2 ? -1 : 1;
  return (t, o) => {
    if (t < 0.5) {
      fall(t / 0.5, o);
      return;
    }
    const e = (t - 0.5) / 0.5;
    const go = smooth(0, 0.3, e);
    o[0] = mix(at(0.004), at(d) - dir * wide * 0.5, go) + dir * wide * smooth(0.25, 1, e);
    o[1] = mix(hz, yOf(d), go) + 1.2 * Math.sin(e * 9 + d * 30) * go;
    o[2] = -20;
    o[3] = 0.2 * (1 - 0.6 * d) * smooth(0.3, 0.5, e) * (1 - smooth(0.82, 1, e));
    o[4] = 0.4;
  };
};

/* ------------------------------------------------------------------ 3: a whale under hanging water; the door of the house on the mountain */

const whaleGirth = profile([
  [0, 0.1], [0.1, 0.16], [0.25, 0.4], [0.42, 0.78], [0.56, 0.98], [0.68, 1], [0.82, 0.99], [0.93, 0.85], [1, 0.1],
]);

const whale: Maker = (L, _side, l, j) => {
  const { gutter: G, h: H } = L;
  const id = l * LOCK + j + 20000;
  const k = unit(L);
  const cx = G * 0.5;
  const y0 = H * 0.275;
  const y1 = H * 0.275 + 452 * k;
  const axis = (s: number, out: number[]) => {
    out[0] = cx + k * (16 - 36 * Math.sin(Math.PI * s ** 0.92) + 10 * s * s);
    out[1] = mix(y0, y1, s);
  };
  const a = [0, 0];
  const b = [0, 0];
  if (l >= 26) {
    // The underside of the water that hangs over that story, seen from below.
    const d = ((l - 26) * LOCK + j) / (6 * LOCK);
    const amp = k * mix(12, 2, d ** 0.7);
    const y = H * mix(0.0, 0.15, d ** 0.62);
    const len = 0.026 * (1 + 1.5 * d);
    const near = 0.35 + 0.65 * hash(id, 2);
    return (t, o) => {
      const x = G * mix(-0.15, 1.2, t);
      const ph = x * len + d * 9;
      o[0] = x;
      o[1] = y + amp * Math.sin(ph) + amp * 0.5 * Math.sin(ph * 2.3 + d * 14);
      o[2] = 70 * (1 - d) - 30;
      const crest = 0.5 + 0.5 * Math.cos(ph + 0.6);
      o[3] = near * (0.06 + 0.5 * crest ** 3) * (1 - 0.8 * smooth(0.7, 1, d)) * smooth(0, 0.15, t) * (1 - smooth(0.8, 1, t)) * (0.6 + 0.6 * Math.exp(-(((x - cx) / (80 * k)) ** 2)));
      o[4] = 0.5 * crest;
    };
  }
  if (l >= 20) {
    // Two long fins, trailing upwards as it sinks.
    const right = l < 23;
    const n = 3;
    const v = ((((right ? l - 20 : l - 23) * LOCK + j + 0.5) / (n * LOCK)) * 2 - 1);
    const hand = right ? 1 : -1;
    axis(0.62, a);
    const rx = a[0] + hand * 58 * k * 0.86;
    const ry = a[1];
    const long = k * (right ? 200 : 182) * (0.76 + 0.24 * hash(id, 3) ** 0.5);
    const loose = gauss(id, 4);
    return (t, o) => {
      if (t < 0.45) {
        const f = t / 0.45;
        axis(f * 0.62, b);
        o[0] = b[0] + hand * 58 * k * 0.86 * f ** 3;
        o[1] = mix(-90, b[1], smooth(0, 0.5, f));
        o[2] = -20;
        o[3] = 0;
        return;
      }
      const q = (t - 0.45) / 0.55;
      const blade = k * (4 + 15 * Math.sin(Math.PI * q ** 0.8) ** 1.1) * (1 - 0.9 * q * q) * (1 + 0.07 * Math.sin(q * 26) * (v * hand > 0 ? 1 : 0));
      const bend = hand * k * (right ? 38 : 32) * Math.sin(q * 2.05);
      const tip = smooth(0.7, 1, q);
      o[0] = rx - hand * 7 * k * (1 - q) + bend + blade * v * 0.92 + tip * tip * loose * 9 * k;
      o[1] = ry - long * q ** 1.15 + blade * v * 0.5 * hand + 14 * k * Math.sin(q * 3);
      o[2] = right ? 46 : -58;
      o[3] = (right ? 0.62 : 0.26) * smooth(0, 0.12, q) * (1 - tip) * (0.55 + 0.45 * v * hand) * (0.7 + 0.5 * hash(id, 5));
      o[4] = right ? 0.3 : -0.4;
    };
  }
  // Flukes, body and head in one strand: down from the torn edge of the tail to the chin.
  const u = ((l * LOCK + j + 0.5) / (20 * LOCK)) * 2 - 1;
  const psi = u * 1.6;
  const belly = 0.62;
  const across = psi - belly;
  const lit = Math.max(0, 0.82 * Math.sin(psi) + 0.5 * Math.cos(psi));
  const base = 0.03 + 1.4 * lit ** 1.7 + 0.45 * Math.exp(-(((psi + 1.5) / 0.09) ** 2));
  const throat = 1 - smooth(0.78, 0.94, Math.abs(across));
  const groove = 0.05 + 1.75 * (0.5 + 0.5 * Math.cos(across * 50)) ** 2.4;
  const wide = Math.abs(u);
  const hand = u < 0 ? -1 : 1;
  const ex = hand * k * (4 + 94 * wide);
  const ey = -k * (43 + 17 * Math.sin(Math.PI * wide ** 0.75) - 12 * wide * wide) * (1 + 0.04 * gauss(id, 6));
  const sweep = mix(1.05, 1.6, wide);
  const droop = 1 + 0.45 * wide;
  const drift = noise1(u * 9, 4);
  const thread = hash(id, 8) < 0.4 ? 0.2 : 0.03;
  axis(0, a);
  const tx = a[0];
  const ty = a[1];
  return (t, o) => {
    if (t < 0.34) {
      const out = t < 0.13 ? 1 : (0.34 - t) / 0.21;
      const x = ex * out ** sweep + 58 * k * whaleGirth(0) * Math.sin(psi) * (1 - out);
      const y = (ey * Math.sin((Math.PI / 2) * out * droop)) / Math.sin((Math.PI / 2) * droop);
      o[0] = tx + x;
      o[1] = ty + y;
      o[2] = 30 * hand * out;
      o[3] = (0.32 + 0.34 * (hand > 0 ? 1 : 0.35)) * (1 - 0.45 * smooth(0.75, 1, out)) * (0.75 + 0.5 * hash(id, 9));
      o[4] = 0.35 * hand;
      if (t < 0.13) {
        // Loose threads from the torn edge up into the water.
        const f = 1 - t / 0.13;
        o[0] += f * drift * 26 * k + 5 * Math.sin(f * 6 + u * 9);
        o[1] = mix(o[1], H * 0.09, f);
        o[3] = thread * (1 - f) ** 1.5 + o[3] * smooth(0.8, 1, 1 - f) * 0.6;
      }
      return;
    }
    const s = 1 - (1 - (t - 0.34) / 0.66) ** 1.12;
    axis(s, a);
    axis(s + 0.01, b);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const m = Math.hypot(dx, dy) || 1;
    // The upper jaw is slender, the throat full.
    const r = 58 * k * whaleGirth(s) * (psi < belly - 0.9 ? 1 - 0.24 * smooth(0.76, 1, s) : 1);
    const lat = r * Math.sin(psi);
    o[0] = a[0] + (dy / m) * lat;
    o[1] = a[1] - (dx / m) * lat;
    o[2] = r * Math.cos(psi);
    // The mouth runs from the tip of the snout in a long bow to the eye and turns down behind it; the lip is
    // bright, the strand below it dark. The eye is a gap among the strands.
    const mouth = across - mix(-1.02, -0.36, smooth(0.79, 1, s)) - 0.3 * (1 - smooth(0.755, 0.81, s)) + 0.13 * Math.sin(Math.PI * clamp((s - 0.79) / 0.21));
    const here = smooth(0.755, 0.785, s) * (1 - smooth(0.985, 1, s));
    const pleats = throat * smooth(0.4, 0.55, s) * mix(1, smooth(0, 0.08, mouth), here);
    const eye = Math.hypot((s - 0.772) / 0.013, (across + 1.2) / 0.085);
    o[3] = base * mix(1, groove, pleats) * (0.85 + 0.25 * smooth(0.3, 0.6, s)) * (1 - 0.85 * here * Math.exp(-(((mouth - 0.075) / 0.045) ** 2)));
    o[3] = (o[3] + 1.05 * here * Math.exp(-((mouth / 0.032) ** 2))) * smooth(0.75, 1.35, eye) + (eye < 0.35 ? 0.8 : 0);
    o[4] = mix(-0.55, 0.75, lit ** 1.4) + 0.2 * pleats;
  };
};

const doorway: Maker = (L, _side, l, j) => {
  const { gutter: G, h: H } = L;
  const id = l * LOCK + j + 30000;
  const k = unit(L);
  const cx = G * 0.5;
  const base = H * 0.76;
  const spring = base - 176 * k;
  const jamb = 40 * k;
  const crown = 78 * k;
  const eave = { x: 92 * k, y: base - 246 * k };
  const apex = eave.y - 176 * k;
  /** Down one side of a pointed arch and its jamb, `off` px outside the opening; s 0 at the crown, 1 on the ground. */
  const arch = (off: number, s: number, out: number[]) => {
    const x = jamb + off;
    const cut = 0.45;
    if (s < cut) {
      const f = s / cut;
      // A circle struck from beyond the middle, as a mason would.
      const top = spring - crown - off * 1.25;
      const c = (x * x - (spring - top) ** 2) / (2 * x);
      const r = x - c;
      const a0 = Math.acos(clamp(-c / r, -1, 1));
      const a1 = a0 * (1 - f);
      out[0] = c + r * Math.cos(a1);
      out[1] = spring - r * Math.sin(a1);
    } else {
      out[0] = x;
      out[1] = mix(spring, base, (s - cut) / (1 - cut));
    }
  };
  const n1 = gauss(id, 2);
  const n2 = gauss(id, 3);
  const string = 0.05 + 0.12 * hash(id, 13) ** 3;
  /** Straight threads from above, like the strings of a harp, down to where the strand starts its line. */
  const fall = (x: number, y: number, f: number, o: Point, from = x) => {
    o[0] = mix(from, x, f ** 4);
    o[1] = mix(-90, y, f);
    o[2] = -30;
    o[3] = string * smooth(0, 0.3, f) * (1 - smooth(0.55, 1, f));
  };
  if (l < 7) {
    // The gable: a steep roof line three times, the finial on its point, and the edges of the wall.
    const hand = l % 2 ? 1 : -1;
    const line = [0, 9, 19][j % 3] * k;
    const spike = l === 6;
    const from = cx + hand * G * 0.4 * hash(id, 4);
    return (t, o) => {
      if (spike) {
        const f = clamp(t / 0.4);
        if (t < 0.4) return fall(cx, apex - 40 * k, f, o, from);
        const s = (t - 0.4) / 0.6;
        const fat = k * (0.8 + 4.2 * Math.exp(-(((s - 0.42) / 0.09) ** 2)) + 2.6 * Math.exp(-(((s - 0.72) / 0.05) ** 2)));
        o[0] = cx + fat * Math.sin(j * 0.7 + s * 5);
        o[1] = mix(apex - 40 * k, apex + 4, s);
        o[2] = fat * Math.cos(j * 0.7 + s * 5);
        o[3] = 0.7 * (0.4 + 0.6 * s);
        o[4] = 0.5;
        return;
      }
      if (t < 0.26) return fall(cx + hand * line * 0.4, apex + line * 1.5, t / 0.26, o, from);
      const s = (t - 0.26) / 0.74;
      const cut = 0.52;
      if (s < cut) {
        const f = s / cut;
        // The slope swings out a little towards the eave.
        o[0] = cx + hand * mix(line * 0.4, eave.x - line * 0.55, f ** 0.94) + n1 * 0.7;
        o[1] = mix(apex + line * 1.5, eave.y + (line ? line * 0.2 : 0), f) + n2 * 0.7;
        o[3] = [0.46, 0.25, 0.17][j % 3] * smooth(0, 0.1, f);
      } else {
        const f = (s - cut) / (1 - cut);
        o[0] = cx + hand * (eave.x - 13 * k - line * 0.5) + n1 * 0.6;
        o[1] = mix(eave.y + 6 * k, base, f);
        o[3] = [0.2, 0.12, 0.08][j % 3] * (1 - 0.5 * f);
      }
      o[2] = 10;
      o[4] = 0.35;
    };
  }
  if (l < 15) {
    // The arch, in four orders of stone.
    const hand = l % 2 ? 1 : -1;
    const order = Math.floor(j / 16);
    const off = [0, 7, 14, 23][order] * k + n1 * 0.6;
    const light = [0.52, 0.27, 0.19, 0.32][order] * (hand > 0 ? 1 : 0.75);
    const from = cx + G * 0.3 * hand * hash(id, 4);
    const p = [0, 0];
    return (t, o) => {
      arch(off, 0, p);
      if (t < 0.28) return fall(cx + hand * p[0], p[1], t / 0.28, o, from);
      const s = (t - 0.28) / 0.72;
      arch(off, s, p);
      o[0] = cx + hand * p[0];
      o[1] = p[1] + n2 * 0.4;
      o[2] = 24 - off * 0.6;
      o[3] = light * (1 - 0.35 * smooth(0.5, 1, s)) * (0.4 + 0.6 * smooth(0, 0.04, s));
      o[4] = 0.45;
    };
  }
  if (l < 19) {
    // The door, ajar: planks that lean into the dark, and the light that comes past its edge.
    const row = (l - 15) * LOCK + j;
    const planks = 168;
    const p = [0, 0];
    if (row < planks) {
      const u = (Math.floor(row / 12) + 0.5) / 14;
      const x = mix(-0.98, 0.52, u) * jamb;
      // Where the arch stands over this plank.
      let lo = 0;
      for (let i = 0; i <= 40; i += 1) {
        arch(0, (i / 40) * 0.45, p);
        if (p[0] >= Math.abs(x)) break;
        lo = i / 40;
      }
      arch(0, lo * 0.45, p);
      const top = p[1] + 7 * k;
      return (t, o) => {
        if (t < 0.3) return fall(cx + x, top, t / 0.3, o);
        const s = (t - 0.3) / 0.7;
        o[0] = cx + x + n1 * 0.5;
        o[1] = mix(top, base - u * 5 * k, s);
        o[2] = -8 - 26 * u;
        const band = Math.exp(-(((s - 0.3) / 0.018) ** 2)) + Math.exp(-(((s - 0.78) / 0.018) ** 2));
        o[3] = (0.1 + 0.05 * hash(row, 5)) * (1 - 0.5 * s) + 0.28 * band;
        o[4] = -0.6;
      };
    }
    const v = (row - planks + 0.5) / (4 * LOCK - planks);
    return (t, o) => {
      const x = cx + jamb * mix(0.56, 0.78, v);
      const top = spring - crown * 0.42 + 10 * v * k;
      if (t < 0.3) return fall(x, top, t / 0.3, o);
      const s = (t - 0.3) / 0.7;
      // Inside it is a sliver; on the steps it opens into a fan.
      const fan = smooth(0.66, 1, s);
      o[0] = x + fan * (v - 0.36) * 74 * k;
      o[1] = s < 0.66 ? mix(top, base, s / 0.66) : base + (s - 0.66) * 260 * k;
      o[2] = 6;
      o[3] = (0.85 * (1 - fan) + 0.2 * fan) * smooth(0, 0.12, s) * (1 - smooth(0.88, 1, s)) * (0.6 + 0.5 * Math.sin(Math.PI * v));
      o[4] = 0.9 - 0.6 * fan;
    };
  }
  if (l < 26) {
    // Ridges behind the house, one behind the other, sinking into haze.
    const m = Math.floor((l - 19) / 2.34);
    const d = ((l - 19 - Math.ceil(m * 2.34)) * LOCK + j) / (3 * LOCK);
    const y0 = H * [0.54, 0.63, 0.715][m];
    const high = H * [0.17, 0.12, 0.075][m];
    const deep = d ** 1.25 * H * 0.14;
    const light = 0.4 * (1 - d) ** 2.2 * [0.55, 0.75, 1][m];
    return (t, o) => {
      const f = clamp((t - 0.24) / 0.76);
      const x = mix(-0.15, 1.15, f) * G;
      const peak = Math.exp(-(((x / G - [0.76, 0.16, 0.86][m]) / 0.3) ** 2)) + 0.4 * Math.exp(-(((x / G - [0.05, 0.75, 0.3][m]) / 0.2) ** 2));
      const rock = 0.09 * noise1(x * 0.045, m * 7 + 1) + 0.03 * noise1(x * 0.1, m * 7 + 2);
      const ridge = y0 - high * (peak + rock);
      o[0] = x;
      o[1] = ridge + deep + (y0 - ridge) * 0.35 * d;
      o[2] = -110 + m * 40;
      // The house stands before them.
      const behind = smooth(0.2, 0.42, Math.abs(x / G - 0.5));
      o[3] = light * smooth(0, 0.2, f) * (1 - smooth(0.72, 1, f)) * mix(0.12, 1, behind);
      if (t < 0.24) {
        const g = t / 0.24;
        o[0] = mix(-0.02 * G, -0.15 * G, g);
        o[1] = mix(-90, o[1], g);
        o[3] = 0.02;
      }
    };
  }
  // The steps down from the door, towards the reader.
  const row = (l - 26) * LOCK + j;
  const kth = Math.floor(row / 24);
  const n = Math.ceil((6 * LOCK) / 24);
  const q = (kth / n) ** 1.2;
  const y = base + 3 + (H * 1.05 - base) * q;
  const half = mix(58 * k, G * 0.56, q);
  const line = row % 24;
  const lip = line < 15 ? (gauss(id, 8) * 0.45 + 0.4) * mix(0.8, 2.2, q) : mix(2, 11, q) * ((line - 15) / 9);
  const light = line < 15 ? 0.5 : 0.1;
  return (t, o) => {
    const f = clamp(t / 0.4);
    const e = clamp((t - 0.4) / 0.6);
    o[0] = cx + G * 0.05 * Math.sin(q * 3) + half * mix(-1, 1, e);
    o[1] = y + lip;
    o[2] = 40 + q * 80;
    o[3] = light * smooth(0, 0.16, e) * (1 - smooth(0.84, 1, e)) * (1 - 0.5 * q);
    if (t < 0.4) {
      o[1] = mix(-90, o[1], f);
      o[0] = mix(cx, o[0], f ** 4);
      o[2] = mix(-120, o[2], f);
      o[3] = 0;
    }
  };
};

/* ------------------------------------------------------------------ 4: two cloths on the loom */

const WARP_LOCKS = 10;
const WEFT_LOCKS = 17;
const SHUTTLE_LOCK = 31;
/** Share of a weft strand that hangs in the gutter; the rest crosses the cloth. */
const WEFT_BEND = 0.3;

const loom: Maker = (L, side, l, j) => {
  const { w: W, h: H, gutter: G } = L;
  const id = side * SIDE + l * LOCK + j + 40000;
  const { inner, outer, width } = clothEdges(L);
  const topY = H * CLOTH.top;
  const end = H * CLOTH.end;
  const fell = mix(topY, end, WOVEN);
  const cloth = (u: number, y: number, o: Point) => {
    const a = u * (side ? 15 : 17) + 1.3 * Math.sin(u * 5.1 + side * 2.2 + 0.4) + 1.1 * Math.sin((y / H) * 5.2 + u * 3.1 + side) + side * 1.4;
    // Flat where it begins and, on the city's cloth, under the figure, so the dome stays round.
    let deep = (0.55 + 0.45 * Math.sin(u * 7.3 + side * 1.9 + 0.8)) * smooth(-0.05, side ? 0.2 : 0.7, u) ** (side ? 1 : 1.5);
    if (side) deep *= 1 - 0.9 * smooth(0.13, 0.26, u) * (1 - smooth(0.74, 0.88, u));
    o[0] = outer + width * u + 8 * Math.sin(a) * deep;
    o[1] = y + 15 * Math.sin(u * Math.PI) * smooth(0, H * 0.5, y) * (side ? 0.5 : 1) + 3.5 * Math.cos(a) * deep;
    o[2] = 25 * Math.cos(a) * deep;
  };
  if (l < WARP_LOCKS) {
    // Warp: gathered at the zenith, straight through the cloth, loose below it.
    const even = (l * LOCK + j + 0.5) / (WARP_LOCKS * LOCK);
    // Towards both edges the threads stand further apart, are thinner and hang less far, each in its own way.
    const rim = smooth(0, 0.17, Math.min(even, 1 - even) + 0.05 * (hash(id, 11) - 0.5));
    const u = even + (even < 0.5 ? -1 : 1) * 0.045 * (1 - rim) * hash(id, 12);
    const len = mix(fell, H * (0.665 + 0.075 * hash(id, 1) + 0.03 * noise1(u * 30, side + 3)), mix(0.25 + 0.6 * hash(id, 13), 1, rim));
    const hair = (0.35 + 1.2 * hash(id, 3) ** 3) * mix(0.12, 1, rim);
    const sway = 15 * noise1(u * 9, side * 5) + 6 * gauss(id, 2);
    const deepen = 30 * noise1(u * 7, side + 9);
    return (t, o) => {
      if (t < 0.22) {
        const f = t / 0.22;
        cloth(u, topY, o);
        o[0] = mix(W * 0.5 - 40, o[0], 1 - (1 - f) ** 2.2);
        o[1] = mix(-120, o[1], f);
        o[2] = mix(-200, o[2], f);
        o[3] = 0.16 * f;
        return;
      }
      const y = mix(topY, len, (t - 0.22) / 0.78);
      cloth(u, y, o);
      const loose = smooth(fell, len, y);
      o[0] += loose * loose * sway;
      o[2] += loose * deepen;
      o[3] = mix(0.1 * smooth(0, 0.2, u), 0.9, smooth(fell - 8, fell + 6, y)) * (1 - 0.85 * smooth(0.55, 1, loose)) * hair;
    };
  }
  if (l < WARP_LOCKS + WEFT_LOCKS) {
    // Weft: comes down the gutter, turns and crosses the cloth.
    const v = ((l - WARP_LOCKS) * LOCK + j) / (WEFT_LOCKS * LOCK);
    const y = mix(topY, end, v);
    const own = 0.75 + 0.5 * hash(id, 4);
    const start: Point = [0, 0, 0, 0, 0];
    const next: Point = [0, 0, 0, 0, 0];
    cloth(0, y, start);
    cloth(0.01, y, next);
    // The strand runs into its row in the row's own direction and has done all its bending by then (that is what the
    // 3 below does), so its sheen fades slowly and nothing shows where it becomes cloth.
    const pace = (WEFT_BEND / (1 - WEFT_BEND)) * 150;
    const x0 = G * (0.24 + 0.44 * (1 - v));
    const fall = (start[1] + 90) * 3;
    const into = (from: number, i: number, f: number) => {
      const [f2, f3] = [f * f, f * f * f];
      return mix(from, start[i], 3 * f2 - 2 * f3) + (f3 - f2) * (next[i] - start[i]) * pace + (i === 1 ? (f3 - 2 * f2 + f) * fall : 0);
    };
    const last = 1 - 0.09 * hash(id, 14);
    return (t, o) => {
      if (t < WEFT_BEND) {
        const f = t / WEFT_BEND;
        const a = v * 9 + f * 2.2;
        const free = 1 - smooth(0.3, 1, f);
        o[0] = into(x0, 0, f) + G * 0.11 * Math.sin(a) * free;
        o[1] = into(-90, 1, f);
        o[2] = into(0, 2, f) + 34 * Math.cos(a) * free;
        o[3] = mix(0.4 * own, 0.55, free) * smooth(0, 0.3, f) * smooth(0, 0.3, v);
        return;
      }
      const u = (t - WEFT_BEND) / (1 - WEFT_BEND);
      cloth(u, y, o);
      // The figure in the cloth: rings of sound for the ship, towers under a dome for the city.
      const px = (u - 0.5) * width;
      const below = y - fell;
      let mark = 0;
      if (side === 0) {
        const d = Math.hypot(px, below - 5);
        for (const r of [22, 50, 80, 112]) mark += Math.exp(-(((d - r) / 3.4) ** 2));
      } else {
        const c = Math.round(px / 19);
        const tall = [104, 60, 82, 40, 56, 28][Math.abs(c)] ?? 0;
        const stem = below > 0 ? 1 : smooth(-tall - 4, -tall + 4, below);
        mark += 0.95 * stem * (Math.abs(px - c * 19) < 5 && tall ? 1 : 0);
        mark += 1.1 * Math.exp(-(((Math.hypot(px, below) - 134) / 3) ** 2)) * (below < 4 ? 1 : 0);
        if (Math.abs(below - 9) < 2.4 && Math.abs(px) < 138) mark = 1;
      }
      // Its rows end like threads, not along a line.
      const edge = (1 - smooth(last - 0.1, last, u)) * smooth(0, 0.3, v);
      o[3] = (0.4 + 1.7 * mark) * edge * own;
    };
  }
  if (l === SHUTTLE_LOCK) {
    // The last thread of each side runs under the fell; the left one winds the shuttle between the cloths.
    const v = (j + 0.5) / LOCK;
    const a = v * TAU;
    const sx = W * 0.5 - 39;
    const edge: Point = [0, 0, 0, 0, 0];
    cloth(1, fell + 5, edge);
    edge[0] = Math.min(edge[0], inner + 9);
    return (t, o) => {
      const f = clamp((t - 0.25) / 0.4);
      if (t < 0.65) {
        cloth(f, fell + 5, o);
        o[1] += 4 * Math.sin(f * 7) * f + (v - 0.5) * 1.2;
        o[3] = (0.25 + 0.5 * f * f) * smooth(0, 0.2, f);
        if (t < 0.25) {
          o[0] = mix(G * 0.5, o[0], smooth(0.4, 1, t / 0.25));
          o[1] = mix(-90, o[1], t / 0.25);
          o[3] = 0;
        }
        return;
      }
      const e = (t - 0.65) / 0.35;
      const run = clamp(e / 0.35);
      const sit = clamp((e - 0.35) / 0.65);
      const fat = side ? 0 : 6.4 * Math.sin(Math.PI * sit) ** 0.8;
      o[0] = e < 0.35 ? mix(edge[0], sx, run) : sx + (side ? 0 : 78 * sit);
      o[1] = mix(edge[1], fell + 7, smooth(0, 1, run)) + 3 * Math.sin(run * Math.PI) + fat * Math.cos(a);
      o[2] = 20 + fat * Math.sin(a);
      o[3] = e < 0.35 ? 0.5 : side ? 0 : 0.3 + 1.6 * Math.max(0, -0.8 * Math.cos(a) + 0.4 * Math.sin(a));
      o[4] = 0.6;
    };
  }
  // What the loom does not take stays a curtain in the gutter.
  const quiet = veil(L, ((l - WARP_LOCKS - WEFT_LOCKS) * LOCK + j) / (4 * LOCK), 5 + side, 0.39);
  return (t, o) => {
    quiet(t, o);
    o[2] += 60;
  };
};

/* ------------------------------------------------------------------ 5: the cloth comes undone into long feathers */

const feather: Maker = (L, side, l, j) => {
  const { gutter: G, h: H } = L;
  const back = l >= 23;
  const n = back ? 9 : 23;
  const id = side * SIDE + l * LOCK + j + 50000;
  const s0 = (((back ? l - 23 : l) * LOCK + j + 0.5) / (n * LOCK)) ** 0.92;
  const hand = j % 2 ? 1 : -1;
  const len = back ? H * 1.25 : H * 0.98;
  const y0 = back ? -H * 0.2 : -H * 0.06;
  const spine = (s: number, o: Point) => {
    o[0] = G * (back ? 0.74 : 0.46) + G * (back ? 0.13 : 0.1) * Math.sin(s * 3.3 + (back ? 2.4 : 0.3)) - G * 0.06 * s;
    o[1] = y0 + len * s;
    o[2] = (back ? -240 : 20) + 36 * Math.sin(s * 2.8);
  };
  const split = 0.08 + 0.42 * s0;
  const body = Math.sin(Math.PI * clamp(s0 * 0.96 + 0.02) ** 0.62) ** 0.62;
  // Barbs cling together and part here and there.
  const clump = noise1(s0 * 34 + hand * 3, side * 3 + (back ? 9 : 1));
  const reach = G * (back ? 0.62 : 0.43) * body * (hand < 0 ? 1 : 0.86) * (1 + 0.07 * clump + 0.05 * hash(id, 2));
  const down = 1 - smooth(0, 0.17, s0);
  const thin = 0.4 + 0.6 * hash(id, 1);
  const own = 0.7 + 0.5 * hash(id, 4);
  const curl = gauss(id, 3);
  return (t, o) => {
    if (t < split) {
      const s = s0 * (t / split);
      spine(s, o);
      const r = 1.7 * (1 - 0.75 * s);
      o[0] += r * Math.cos(id) * thin;
      o[2] += r * Math.sin(id);
      o[3] = (back ? 0.006 : 0.017) * smooth(0, 0.1, t);
      return;
    }
    const q = (t - split) / (1 - split);
    spine(s0 + (q * reach * (1.75 + 0.3 * clump) * (1 - 0.5 * s0)) / len, o);
    o[0] += hand * reach * (1 - (1 - q) ** 1.5) + down * 12 * Math.sin(q * 7 + id * 0.7) * q;
    o[1] += clump * 9 * q * q + down * 20 * q * curl;
    o[2] += 34 * q * q + 10 * Math.sin(s0 * 46 + hand) * q;
    o[3] = (back ? 0.5 : 1) * (0.42 + 0.75 * q ** 0.8) * (1 - 0.8 * smooth(0.8, 1, q)) * own;
  };
};

/* ------------------------------------------------------------------ 6: a koi in the water behind the footer */

const koiGirth = profile([
  [0, 0.2], [0.1, 0.3], [0.28, 0.68], [0.48, 0.96], [0.64, 1], [0.78, 0.88], [0.87, 0.73], [0.935, 0.55], [0.975, 0.36], [1, 0.08],
]);
/** Where along a strand of the left side the fish begins. */
export const KOI_BODY = 0.46;
/** [place along the body, across, half length, half width] of the patches. */
const PATCHES = [
  [0.89, 0, 0.045, 0.6], [0.66, -0.16, 0.085, 0.72], [0.42, 0.2, 0.075, 0.66], [0.17, -0.05, 0.055, 0.8],
] as const;

const koi: Maker = (L, side, l, j) => {
  const { w: W, h: H, gutter: G } = L;
  const id = side * SIDE + l * LOCK + j + 60000;
  const cx = W * 0.5;
  const Y = (share: number) => fromBottom(H, share);
  if (side === 1) {
    // The other stream falls into the water and sends its rings across.
    const lx = G * 0.44;
    const ly = Y(0.632);
    const v = ((l * LOCK + j) / SIDE) * 2 - 1;
    const ring = Math.min(8, Math.floor(9 * ((((l * 7) % LOCKS) + 0.5) / LOCKS) ** 1.3));
    const r = (24 * 1.47 ** ring + ring * 4) * (1 + (0.006 + 0.05 * hash(id, 2) ** 4) * gauss(id, 5));
    const turn = TAU * ((j + 0.5) / LOCK + hash(l, 3));
    const spin = (0.7 + 1.4 / (1 + ring * 0.4)) * (l % 2 ? 1.4 : -1.4);
    return (t, o) => {
      const f = clamp(t / 0.42);
      if (t < 0.42) {
        const th = v * 13 + f * 5 + 1.3 * Math.sin(v * 3 + f * 4);
        const rw = G * 0.3 * (1 - f) ** 0.62 * (1 + 0.12 * Math.sin(f * 7 + v)) + 4;
        o[0] = lx + rw * (v + 0.2 * Math.sin(th)) + 16 * Math.sin(f * 4.1) * (1 - f * f);
        o[1] = mix(-90, ly, f);
        o[2] = rw * 0.8 * Math.cos(th);
        o[3] = 0.62 * smooth(0, 0.25, f);
        return;
      }
      const e = (t - 0.42) / 0.58;
      const go = smooth(0, 0.18, e);
      const a = turn + spin * (e - 0.5);
      o[0] = lx + r * Math.cos(a) * go;
      o[1] = ly + r * Math.sin(a) * go * 0.19 + Math.min(1, r / 260) * Math.sin(a * 6 + ring) * go;
      o[2] = 0;
      o[3] = (0.62 / (1 + ring * 0.42)) * smooth(0.05, 0.35, e) * (1 - smooth(0.65, 1, e)) * (0.35 + 0.65 * smooth(-1, 0.6, Math.sin(a * 2 + ring * 1.7)));
    };
  }
  const flat = 0.8;
  const size = Math.min(1, (W - 2 * G) / 1080);
  const long = 428 * size;
  const fat = 53 * size;
  const axis = (s: number, out: number[]) => {
    // s 0 at the root of the tail, 1 at the mouth
    out[0] = cx - 150 * size + long * s;
    out[1] = Y(0.638) - (36 * Math.sin(s * 4.3 - 1.05) + 16 * s) * size;
  };
  const near = [0, 0];
  const frame = (s: number, out: number[]) => {
    axis(s, out);
    axis(s + 0.01, near);
    const tx = near[0] - out[0];
    const ty = (near[1] - out[1]) / flat;
    const m = Math.hypot(tx, ty) || 1;
    out[2] = tx / m;
    out[3] = ty / m;
  };
  // Which part of the fish a lock belongs to: 0 body, 1 fins behind the gills, 2 fins further back, 3 the fin on its back, 4 whiskers.
  const kind = l < 21 ? 0 : l < 27 ? 1 : l < 29 ? 2 : l < 31 ? 3 : 4;
  const u = kind === 0 ? (l * LOCK + j + 0.5) / (21 * LOCK) : kind === 1 ? (((l - 21) >> 1) * LOCK + j) / (3 * LOCK) : kind === 3 ? ((l - 29) * LOCK + j) / (2 * LOCK) : j / LOCK;
  const v = u * 2 - 1;
  // The stream touches the water and settles on it like silk: every strand finds its own way out into one long S.
  const at0 = [0, 0, 0, 0];
  frame(0, at0);
  const root = fat * koiGirth(0);
  const seam = [at0[0] - at0[3] * root * v, at0[1] + at0[2] * root * v * flat] as const;
  const before = [seam[0] - at0[2] * 34 * size, seam[1] - at0[3] * 34 * size * flat] as const;
  const fold = 0.16 * Math.sin(v * 10 + 0.8);
  const w = v + fold;
  const settle = curve(
    [
      [G * 0.42 + w * G * 0.27, -90],
      [G * 0.5 + w * G * 0.17, Y(0.3)],
      [G * 0.47 + w * 15, Y(0.6)],
      [G * 0.6 + w * 12, Y(0.668) + w * 16],
      [mix(G, cx, 0.13) - w * 14, Y(0.722) + w * 34],
      [mix(G, cx, 0.29) - w * 26, Y(0.742) + w * 37],
      [mix(G, cx, 0.42) - w * 6, Y(0.733) + v * 43],
      [mix(G, cx, 0.545), Y(0.712) + v * 25],
      [before[0], before[1] + v * 2 * size],
      seam,
    ],
    [0, 0.1, 0.19, 0.225, 0.265, 0.305, 0.345, 0.39, 0.435, KOI_BODY],
  );
  const streamLight = kind ? 0.3 : 1;
  const q = [0, 0, 0, 0];
  const stream: Strand = (t, o) => {
    settle(t, o);
    const lay = smooth(0.17, 0.24, t);
    const close = smooth(0.38, KOI_BODY, t);
    const th = v * mix(13, 10, lay) + t * 24 + mix(1.6 * Math.sin(v * 4 + t * 26), Math.sin(v * 3 + t * 9), lay);
    const deep = (1 - close) * (1 - 0.5 * smooth(0.12, 0.19, t) * (1 - lay));
    o[0] += 5 * Math.sin(th) * deep * (1 - lay);
    o[1] += 5 * Math.cos(th) * deep * lay;
    o[2] = 24 * Math.cos(th) * deep - 45 * (1 - close) + 24 * Math.sin(t * 40 + v * 2.5) * (1 - lay);
    o[3] = streamLight * smooth(0, 0.06, t) * mix(mix(0.5, 0.36, lay), 0.85, close);
    o[4] = 0.75 * close;
  };
  if (kind === 0) {
    const psi = v * 1.62;
    const lit = Math.max(0, -0.42 * Math.sin(psi) + 0.9 * Math.cos(psi));
    const ragged = 0.35 * gauss(id, 11);
    const own = 0.7 + 0.6 * hash(id, 12);
    return (t, o) => {
      if (t < KOI_BODY) return stream(t, o);
      const ss = 1 - (1 - (t - KOI_BODY) / (1 - KOI_BODY)) ** 1.35;
      frame(ss, q);
      const g = fat * koiGirth(ss);
      const lat = g * mix(v, Math.sin(psi), smooth(0, 0.12, ss));
      const up = g * 0.72 * Math.cos(psi);
      o[0] = q[0] - q[3] * lat;
      o[1] = q[1] + q[2] * lat * flat - up * 0.2 * smooth(0, 0.12, ss);
      o[2] = up;
      // Patches are strands that change colour, each a little earlier or later than its neighbour.
      let red = 0;
      for (const [ps, pv, rs, rv] of PATCHES) {
        const d = ((ss - ps) / rs) ** 2 + ((v - pv) / rv) ** 2 + 0.4 * noise2(ss * 14, v * 3 + 9, 3) + ragged;
        red = Math.max(red, 1 - smooth(0.55, 1.35, d));
      }
      const gill = 1 - 0.6 * Math.exp(-(((ss - 0.8 + 0.09 * v * v) / 0.012) ** 2));
      const eye = 1 - 0.95 * Math.exp(-(((ss - 0.915) / 0.014) ** 2) - ((Math.abs(v) - 0.6) / 0.11) ** 2);
      const ridge = 1.5 * Math.exp(-(((v + 0.05) / 0.045) ** 2)) * smooth(0.02, 0.2, ss) * (1 - smooth(0.84, 0.95, ss));
      const rim = 0.5 * smooth(0.9, 1, Math.abs(v));
      const body = (0.16 + 0.95 * lit ** 1.3 + rim) * mix(1, 0.85, red) * gill * eye * own + ridge;
      o[3] = mix(0.85, body, smooth(0, 0.16, ss));
      o[4] = mix(0.75, mix(0.8, -1, red), smooth(0, 0.1, ss));
    };
  }
  const hand = kind === 3 ? 0 : l % 2 ? 1 : -1;
  const rootAt = [0, 0.735 - 0.05 * u, 0.4 - 0.04 * u, 0.36 + 0.3 * u, 0.965][kind];
  const angle = mix(1.5, 0.34, u ** 0.9);
  const fan = [0, 128, 70][kind] * size * (0.66 + 0.34 * Math.sin((0.12 + 0.78 * u) * Math.PI)) * (1 + 0.02 * gauss(id, 8));
  const ray = (0.55 + 0.9 * hash(id, 9) ** 2) * (0.8 + 0.3 * Math.sin(u * 26));
  const whisker = kind === 4 && hash(id, 10) < 0.2;
  return (t, o) => {
    if (t < KOI_BODY) return stream(t, o);
    const s = (t - KOI_BODY) / (1 - KOI_BODY);
    const part = 0.4;
    const run = clamp(s / part);
    frame(rootAt * run, q);
    const [x, y, tx, ty] = q;
    const g = fat * koiGirth(rootAt * run);
    const lat = hand * g * [0, 0.84, 0.8, 0, 0.6][kind] * run + (1 - run) * root * v;
    o[0] = x - ty * lat;
    o[1] = y + tx * lat * flat - g * 0.14 * (1 - Math.abs(hand) * run);
    o[2] = g * 0.5;
    o[3] = mix(0.25, 0.02, smooth(0, 0.3, run));
    if (s <= part) return;
    const e = (s - part) / (1 - part);
    let back: number;
    let out: number;
    let light: number;
    if (kind < 3) {
      // A fan: its first ray points out, its last one back along the body, the edge rounded and soft.
      const a = angle - 0.45 * e * (1 - u * 0.5);
      back = Math.cos(a) * fan * e;
      out = hand * Math.sin(a) * fan * e + 3.5 * Math.sin(u * 14 + e * 4) * e;
      light = ray * (1 - 0.5 * smooth(0.8, 1, e)) * (1.2 - 0.5 * e);
      o[2] += 10 * Math.cos(u * 14 + e * 4) * e;
      o[4] = 0.8 - 0.9 * e;
    } else if (kind === 3) {
      back = (16 + 22 * (1 - u)) * e * size;
      out = -15 * size * Math.sin(Math.min(1, e * 1.25) * 1.57) * Math.sin(Math.PI * (0.12 + 0.8 * u));
      light = 0.7 * (1 - 0.5 * e);
      o[4] = 0.5;
    } else {
      back = -30 * e * size;
      out = hand * (4 + 13 * e) * size + 3 * Math.sin(e * 5);
      light = whisker ? 0.5 * (1 - e) : 0;
    }
    o[0] += -tx * back - ty * out;
    o[1] += (-ty * back + tx * out) * flat;
    o[3] = light * smooth(0, 0.12, e);
  };
};

/* ------------------------------------------------------------------ the seven forms */

interface Form {
  maker(side: number): Maker;
  /** Drawn in px of the left gutter: the right side is its mirror image. */
  mirror(l: number): boolean;
  /** The locks lie side by side like cloth, so their folds catch light. */
  sheet(l: number, side: number): boolean;
  /** How much of its light a strand brings itself, and how much it hides what is behind it. */
  body(l: number, side: number): readonly [own: number, solid: number];
  tint?(l: number, side: number): number;
  weave?(l: number, side: number): number;
}

const plain = () => [0, 0] as const;
const FORMS: readonly Form[] = [
  { maker: () => curtain, mirror: (l) => l < THREAD_LOCK, sheet: (l) => l < THREAD_LOCK, body: plain },
  { maker: () => pool, mirror: () => false, sheet: (l) => l < THREAD_LOCK, body: plain },
  {
    maker: (side) => (side ? moon : crystal),
    mirror: () => true,
    sheet: (l) => l >= 29,
    body: (l, side) => (side ? [l < 13 ? 0.8 : 0.4, 0] : [0.3, 0]),
  },
  {
    maker: (side) => (side ? doorway : whale),
    mirror: () => true,
    sheet: () => false,
    body: (l, side) => (side ? [0.75, 0] : l < 20 ? [0.8, 0.9] : [0.4, 0]),
  },
  {
    maker: () => loom,
    mirror: () => true,
    sheet: (l) => l >= WARP_LOCKS,
    body: plain,
    tint: (l, side) => (l >= WARP_LOCKS && l < WARP_LOCKS + WEFT_LOCKS ? (side ? 1 : -1) : 0),
    weave: (l) => (l >= WARP_LOCKS && l < WARP_LOCKS + WEFT_LOCKS ? WEAVE.cloth : WEAVE.plain),
  },
  { maker: () => feather, mirror: () => true, sheet: () => false, body: plain, tint: (l, side) => (side ? 1 : -1) * (l % 3 === 0 ? 0.85 : 0.3) },
  {
    maker: () => koi,
    mirror: () => true,
    sheet: (l, side) => side === 1 || l < 21,
    body: (l, side) => (side ? [0, 0] : l < 21 ? [0.6, 0.55] : [0.7, 0]),
    weave: (l, side) => (side === 0 && l < 21 ? WEAVE.scales : WEAVE.plain),
  },
];

/** Builds one form, a lock at a time, so a caller without a worker can pause between locks. */
export function* buildForm(index: number, L: FormLayout): Generator<void, BuiltForm> {
  const form = FORMS[index];
  const points = new Float32Array(STRANDS * POINTS * 4);
  const traits = new Float32Array(STRANDS * 4);
  const guides = new Float32Array(2 * LOCKS * GUIDE_POINTS * 2);
  const tones = new Float32Array(LOCK * POINTS);
  const o: Point = [0, 0, 0, 0, 0];
  for (let side = 0; side < 2; side += 1) {
    const maker = form.maker(side);
    for (let l = 0; l < LOCKS; l += 1) {
      const flip = side === 1 && form.mirror(l);
      const first = side * SIDE + l * LOCK;
      const [own, solid] = form.body(l, side);
      const tint = form.tint?.(l, side) ?? 0;
      const weave = form.weave?.(l, side) ?? WEAVE.plain;
      for (let j = 0; j < LOCK; j += 1) {
        const strand = maker(L, side, l, j);
        for (let k = 0; k < POINTS; k += 1) {
          o[4] = 0;
          strand(k / (POINTS - 1), o);
          const at = ((first + j) * POINTS + k) * 4;
          points[at] = flip ? L.w - o[0] : o[0];
          points[at + 1] = o[1];
          points[at + 2] = o[2];
          points[at + 3] = o[3];
          tones[j * POINTS + k] = o[4];
        }
        traits.set([tint, own, solid, weave], (first + j) * 4);
      }
      light(points, first, form.sheet(l, side), tones, index === FORMS.length - 1 ? 0.75 : 0.6);
      const middle = (first + LOCK / 2) * POINTS;
      for (let g = 0; g < GUIDE_POINTS; g += 1) {
        const at = (middle + Math.round((g * (POINTS - 1)) / (GUIDE_POINTS - 1))) * 4;
        guides.set([points[at], points[at + 1]], ((side * LOCKS + l) * GUIDE_POINTS + g) * 2);
      }
      yield;
    }
  }
  return { points, traits, guides };
}

const HALF_WAY = [0.28, -0.17, 0.86] as const;

/** Finishes one lock: folds of a sheet catch light, and strands that crowd together share it. */
function light(points: Float32Array, first: number, sheet: boolean, tones: Float32Array, crowding: number): void {
  const row = POINTS * 4;
  const gains = new Float32Array(POINTS);
  const at = (j: number, k: number) => (first + j) * row + clamp(k, 0, POINTS - 1) * 4;
  // Neighbours are read while light is written, but only their places, never their light.
  for (let j = 0; j < LOCK; j += 1) {
    const from = Math.max(0, j - 2);
    const to = Math.min(LOCK - 1, j + 2);
    for (let k = 0; k < POINTS; k += 1) {
      const a = at(from, k);
      const b = at(to, k);
      const c = at(j, k - 1);
      const d = at(j, k + 1);
      const vx = points[b] - points[a];
      const vy = points[b + 1] - points[a + 1];
      const vz = points[b + 2] - points[a + 2];
      const tx = points[d] - points[c];
      const ty = points[d + 1] - points[c + 1];
      const tz = points[d + 2] - points[c + 2];
      const gap = Math.abs(vx * ty - vy * tx) / (Math.sqrt(tx * tx + ty * ty) || 1) / (to - from);
      let g = clamp((gap + 0.015) / 0.42) ** crowding;
      if (sheet) {
        const nx = vy * tz - vz * ty;
        const ny = vz * tx - vx * tz;
        const nz = vx * ty - vy * tx;
        const m = (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1) * (nz < 0 ? -1 : 1);
        g *= 0.3 + 1.5 * Math.max(0, (nx * HALF_WAY[0] + ny * HALF_WAY[1] + nz * HALF_WAY[2]) / m) ** 9;
      }
      gains[k] = g;
    }
    for (let k = 0; k < POINTS; k += 1) {
      const p = at(j, k) + 3;
      const even = (gains[Math.max(0, k - 1)] + 2 * gains[k] + gains[Math.min(POINTS - 1, k + 1)]) / 4;
      points[p] = packLight(points[p] * even, tones[j * POINTS + k]);
    }
  }
}
