// The strands of the whale in the pool, in its own measure (pure): along the body from the nose, to its right
// and up, in lengths of the body, so the shader can lay them along a swimming spine.

import { clamp, curve, gauss, hash, mix, smooth } from "./silk-math";

export const WHALE_POINTS = 64;
export const WHALE_STRANDS = 704;
/** How the shader treats a strand; travels with the light in steps of 8. */
const KIND = { skin: 0, fin: 1, blade: 2, pleat: 3 } as const;

/** Along the body: height over the axis and depth under it; half the breadth. */
const PLACES = [0, 0.03, 0.09, 0.17, 0.26, 0.38, 0.5, 0.62, 0.73, 0.83, 0.91, 0.97, 1.08];
const flank = curve(
  [[0.003, 0.012], [0.016, 0.036], [0.028, 0.066], [0.043, 0.09], [0.06, 0.103], [0.074, 0.1], [0.075, 0.084], [0.065, 0.062], [0.049, 0.043], [0.032, 0.028], [0.021, 0.018], [0.014, 0.012], [0.006, 0.005]],
  PLACES,
);
const breadth = curve(
  [[0.014, 0], [0.036, 0], [0.056, 0], [0.074, 0], [0.087, 0], [0.09, 0], [0.081, 0], [0.063, 0], [0.043, 0], [0.026, 0], [0.015, 0], [0.01, 0], [0.004, 0]],
  PLACES,
);
const DEG = Math.PI / 180;
/** Where on the flank the mouth runs: nearly level, then down behind the eye. */
const mouth = (s: number) => -4 - 26 * smooth(0, 0.2, s) - 34 * smooth(0.19, 0.245, s);
const EYE = { s: 0.226, at: -10 } as const;

/** Fills `o` with place and light of the strand at `f`, 0..1 along it. */
type Strand = (f: number, o: number[]) => void;

function strandOf(i: number): { kind: number; draw: Strand } {
  const size = [0, 0];
  const half = [0, 0];
  const onSkin = (s: number, angle: number, o: number[]) => {
    flank(s, size);
    breadth(s, half);
    const [c, n] = [Math.cos(angle * DEG), Math.sin(angle * DEG)];
    o[0] = s;
    o[1] = half[0] * Math.sign(c) * Math.abs(c) ** 0.9;
    o[2] = n > 0 ? size[0] * n : size[1] * n;
  };
  const own = 0.55 + 0.9 * hash(i, 3) ** 2;

  if (i < 320) {
    // The skin over back and flanks, down to the mouth line in front and round to the belly behind.
    const u = (i + 0.5) / 320;
    const back = u * 2 - 1;
    const start = 0.012 * hash(i, 1);
    const stop = 0.9 + 0.1 * hash(i, 2);
    return {
      kind: KIND.skin,
      draw(f, o) {
        const s = mix(start, stop, f);
        const low = mix(mouth(s), -40, smooth(0.24, 0.4, s));
        const angle = 90 - (90 - low) * Math.abs(back);
        onSkin(s, back > 0 ? angle : 180 - angle, o);
        const eye = Math.hypot((s - EYE.s) / 0.013, (angle - EYE.at) / 9);
        // Knobs in rows on the flat head, as on every humpback.
        const knobs = s < 0.17 ? 0.5 * Math.max(0, Math.sin(s * 190 + Math.round(Math.abs(back) * 5) * 2)) ** 6 : 0;
        o[3] = (0.8 + knobs) * own * smooth(0, 0.05, f) * (1 - smooth(0.9, 1, f)) * smooth(0.7, 1.5, eye) + (eye < 0.42 ? 1.6 : 0);
      },
    };
  }
  if (i < 512) {
    // The pleats: strands gathered on ridges from the chin to the middle of the belly, plain behind them.
    const n = i - 320;
    const ridges = 26;
    const ridge = n % ridges;
    const place = (ridge + 0.5) / ridges + (gauss(i, 4) * 0.2) / ridges;
    const end = 0.5 + 0.09 * Math.sin(Math.PI * place) + 0.02 * hash(ridge, 5);
    const on = n < 156;
    return {
      kind: KIND.pleat,
      draw(f, o) {
        const s = on ? mix(0.02, end, f) : mix(0.42, 0.95, f);
        const low = mix(mouth(s) - 5, -40, smooth(0.24, 0.4, s));
        onSkin(s, mix(low, -180 - low, on ? place : hash(i, 6)), o);
        o[3] = (on ? 1.05 : 0.5) * own * smooth(0, 0.08, f) * (1 - smooth(on ? 0.82 : 0.6, 1, f));
      },
    };
  }
  if (i < 536) {
    // The curved line of the mouth, brighter on the lip than below it.
    const hand = i % 2;
    const v = (i - 512) / 24;
    return {
      kind: KIND.skin,
      draw(f, o) {
        const s = mix(0.004, 0.242, f);
        const angle = mouth(s) + mix(-2, 4, v);
        onSkin(s, hand ? angle : 180 - angle, o);
        o[1] *= 1.02;
        o[3] = 1.25 * smooth(0, 0.1, f) * (1 - smooth(0.88, 1, f)) * (0.6 + 0.6 * hash(i, 7));
      },
    };
  }
  if (i < 624) {
    // Two long fins; the shader lifts and lowers them about their roots.
    const hand = i % 2 ? 1 : -1;
    const v = ((i - 536) / 88) * 2 - 1;
    const loose = gauss(i, 8);
    const long = 0.29 * (0.86 + 0.14 * hash(i, 9) ** 0.5);
    return {
      kind: KIND.fin,
      draw(f, o) {
        const chord = (0.014 + 0.032 * Math.sin(Math.PI * f ** 0.75)) * (1 - 0.86 * f * f) * (1 + (v < 0 ? 0.16 * Math.sin(f * 28) : 0));
        const tip = smooth(0.75, 1, f);
        o[0] = 0.285 + 0.19 * f ** 1.25 + chord * v + 0.012 * tip * loose;
        o[1] = hand * long * f;
        o[2] = 0.02 * Math.sin(f * 2.4) + 0.006 * tip * loose;
        o[3] = (0.75 + (v < -0.8 ? 0.7 : 0) - 0.3 * Math.abs(v)) * own * smooth(0, 0.12, f) * (1 - 0.75 * tip);
      },
    };
  }
  if (i < 696) {
    // The flukes: out of the stem of the tail, swept back to thin tips, with a notch between them.
    const hand = i % 2 ? 1 : -1;
    const v = ((i - 624) >> 1) / 35;
    const loose = gauss(i, 10);
    return {
      kind: KIND.blade,
      draw(f, o) {
        const q = smooth(0.2, 0.32, f) * clamp((f - 0.2) / 0.8);
        const lead = 0.952 + 0.07 * q ** 1.5;
        const trail = 1.0 + 0.02 * Math.sin(Math.PI * q ** 0.8) + 0.022 * q * q;
        const tip = smooth(0.72, 1, q);
        o[0] = f < 0.2 ? mix(0.86, 0.945, f / 0.2) + 0.03 * v * (f / 0.2) : mix(lead, trail, v) + 0.012 * tip * loose;
        o[1] = hand * (0.004 + 0.158 * Math.sin((Math.PI / 2) * q ** 0.92));
        o[2] = 0.006 * Math.sin(q * 3) + 0.004 * tip * loose;
        o[3] = (0.72 + 0.55 * (v < 0.08 || v > 0.94 ? 1 : 0)) * own * smooth(0, 0.18, f) * (1 - 0.8 * tip);
      },
    };
  }
  // The small fin on the back.
  const v = (i - 696) / 7;
  return {
    kind: KIND.blade,
    draw(f, o) {
      flank(0.62 + 0.05 * f, size);
      o[0] = 0.6 + 0.075 * f + 0.02 * v * f;
      o[1] = 0;
      o[2] = size[0] * 0.98 + 0.026 * Math.sin(Math.PI * f ** 1.5) * (1 - 0.6 * v);
      o[3] = 0.9 * Math.sin(Math.PI * f);
    },
  };
}

/** WHALE_STRANDS rows of WHALE_POINTS texels: along, right, up, and light with the strand's kind packed into it. */
export function whaleBody(): Float32Array<ArrayBuffer> {
  const out = new Float32Array(WHALE_STRANDS * WHALE_POINTS * 4);
  const o = [0, 0, 0, 0];
  for (let i = 0; i < WHALE_STRANDS; i += 1) {
    const { kind, draw } = strandOf(i);
    for (let k = 0; k < WHALE_POINTS; k += 1) {
      draw(k / (WHALE_POINTS - 1), o);
      o[3] = kind * 8 + clamp(o[3], 0, 7.9);
      out.set(o, (i * WHALE_POINTS + k) * 4);
    }
  }
  return out;
}
