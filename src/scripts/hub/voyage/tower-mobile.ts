// The mobile of glass vanes that hangs in the first scene window (pure): one vane a story, on threads from
// rods balanced on one another. Css pixels from the middle and the top of that window, y down.

import type { CardInfo } from "../world/types";
import type { Rgb } from "./tower-day";
import { figureIndex } from "./tower-figures";
import { VANE_FLOATS } from "./tower-renderer-spec";

/** x, middle, half width, half height, turn at rest; from the left, in the order of the shelf. */
const PLACES = [
  [-323, 104, 25, 59, 0.35],
  [-195, 86, 25, 53, -0.6],
  [-61, 114, 26, 64, 0.12],
  [74, 98, 25.5, 58, -0.28],
  [205, 109, 25.5, 61, 0.55],
  [330, 85, 25, 53, -0.2],
] as const;
/** From, to, where it hangs, height, bow. */
const RODS = [
  [-320, -198, -259, 2, 8],
  [208, 326, 267, -1.5, 8],
  [-259, 267, 6, -14, 21],
  [-58, 70, 6, 16, 7],
] as const;
/** The rod each vane hangs from. */
const HANGS = [0, 0, 3, 3, 1, 1] as const;
const ROD_STEPS = 14;
const THICK = 13.6;
export const MOBILE_REACH = 180;

const rodY = (x: number, [a, b, , y, bow]: (typeof RODS)[number]) => {
  const t = (x - a) / (b - a);
  return y + bow * (1 - 4 * t * (1 - t));
};
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Glass in a story's colour, but every vane of the same strength: none may shout. */
export function vaneTint([r, g, b]: Rgb): Rgb {
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  if (!(high > 0)) return [0.62, 0.68, 0.8];
  const share = (high - low) / high;
  // Greys stay clear glass; every real colour gets the same depth.
  const depth = share < 0.45 ? share * 0.6 : 0.62;
  const tone = (c: number) => 1 - depth * (high === low ? 0 : (high - c) / (high - low));
  const raw = [tone(r), tone(g), tone(b)];
  const light = 0.2126 * raw[0] + 0.7152 * raw[1] + 0.0722 * raw[2];
  const k = clamp(0.6 / light, 0.6, 1.12);
  return [Math.min(0.95, raw[0] * k), Math.min(0.95, raw[1] * k), Math.min(0.95, raw[2] * k)];
}

interface Vane {
  psi: number;
  speed: number;
  lean: number;
  leanSpeed: number;
  /** Turns still to make after a press. */
  spin: number;
  shine: number;
  flash: number;
}

export interface Mobile {
  /** The hand gives it a push: at a place (css px, as PLACES), or a side for the keyboard. */
  push(at: { x: number; y: number } | null, side: -1 | 0 | 1): void;
  spin(index: number): void;
  flash(): void;
  /** One step; `faced` is the vane whose card the reader looks at, or -1. With dt 0 everything takes its place at once. */
  step(t: number, dt: number, faced: number, cards: readonly CardInfo[]): void;
  /** Writes the vanes for a window whose top middle lies at (x, y); returns how many. */
  write(out: Float32Array, x: number, y: number, cards: readonly CardInfo[], tints: readonly Rgb[]): number;
  /** Appends rods and threads as lines of 8 numbers from `at` on; returns the new end. */
  lines(out: Float32Array, at: number, x: number, y: number, count: number): number;
  readonly moving: boolean;
}

export function createMobile(rng: () => number): Mobile {
  const vanes: Vane[] = PLACES.map(([, , , , turn]) => ({ psi: turn, speed: 0, lean: 0, leanSpeed: 0, spin: 0, shine: 1, flash: 0 }));
  let restless = 0;

  return {
    push(at, side) {
      restless = 1;
      vanes.forEach((v, i) => {
        const near = at ? Math.exp(-(((at.x - PLACES[i][0]) / 150) ** 2)) : 1;
        const way = side !== 0 ? side : at ? Math.sign(PLACES[i][0] - at.x) || 1 : i % 2 ? 1 : -1;
        v.speed += way * (0.7 + 3.4 * near) * (0.8 + 0.4 * rng());
        v.leanSpeed += way * (0.05 + 0.32 * near) * (0.8 + 0.4 * rng());
      });
    },
    spin(index) {
      if (vanes[index]) vanes[index].spin += Math.PI * 2;
      restless = 1;
    },
    flash() {
      vanes.forEach((v) => {
        v.flash = 1;
        v.speed += (rng() - 0.5) * 2.4;
      });
      restless = 1;
    },
    step(t, dt, faced, cards) {
      let sum = 0;
      vanes.forEach((v, i) => {
        const card = cards[i];
        const rest = i === faced ? 0 : PLACES[i][4] + 0.22 * Math.sin(t * (0.21 + i * 0.037) + i * 1.7);
        const read = card?.kind === "open" ? (card.finished ? 1 : clamp(card.read ?? 0, 0, 1)) : 0;
        const shine = (card?.kind === "open" ? 0.9 + 0.35 * read : 0.72) * (i === faced ? 1.55 : faced >= 0 ? 0.82 : 1);
        if (dt === 0) {
          v.psi = i === faced ? 0 : PLACES[i][4];
          v.speed = v.lean = v.leanSpeed = v.spin = v.flash = 0;
          v.shine = shine;
          return;
        }
        const turning = Math.min(v.spin, dt * 6.4 * Math.min(1, 0.25 + v.spin / 2));
        v.spin -= turning;
        v.speed += (3.1 * (rest - v.psi) - 1.25 * v.speed) * dt;
        v.psi += v.speed * dt;
        v.leanSpeed += (-19 * v.lean - 1.15 * v.leanSpeed) * dt;
        v.lean = clamp(v.lean + v.leanSpeed * dt, -0.16, 0.16);
        v.shine += (shine - v.shine) * (1 - Math.exp(-3.4 * dt));
        v.flash = Math.max(0, v.flash - dt / 1.4);
        sum += Math.abs(v.speed) + Math.abs(v.leanSpeed) * 4 + v.spin;
      });
      restless = sum > 0.5 ? 1 : 0;
    },
    write(out, x, y, cards, tints) {
      const count = Math.min(PLACES.length, cards.length);
      for (let i = 0; i < count; i += 1) {
        const [px, py, w, h] = PLACES[i];
        const v = vanes[i];
        const turn = v.psi + v.spin;
        const at = i * VANE_FLOATS;
        out[at] = x + px + v.lean * h * 0.9;
        out[at + 1] = y + py;
        out[at + 2] = w;
        out[at + 3] = h;
        out[at + 4] = Math.sin(turn);
        out[at + 5] = Math.cos(turn);
        out[at + 6] = v.lean;
        out[at + 7] = figureIndex(cards[i].slug);
        out.set(tints[i] ?? [0.62, 0.68, 0.8], at + 8);
        out[at + 11] = v.shine + 1.5 * v.flash * v.flash;
        out[at + 12] = THICK;
        // A coming story's vane still wears its film.
        out[at + 13] = cards[i].kind === "upcoming" ? 0.32 : cards[i].kind === "locked" ? 0.9 : 0;
      }
      return count;
    },
    lines(out, from, x, y, count) {
      let at = from;
      const put = (x0: number, y0: number, x1: number, y1: number, tone: number, width: number) => {
        if ((at + 1) * 8 > out.length) return;
        out.set([x + x0, y + y0, x + x1, y + y1, tone, tone, tone, width], at * 8);
        at += 1;
      };
      for (const rod of RODS) {
        const [a, b] = rod;
        for (let i = 0; i < ROD_STEPS; i += 1) {
          const [x0, x1] = [a + ((b - a) * i) / ROD_STEPS, a + ((b - a) * (i + 1)) / ROD_STEPS];
          put(x0, rodY(x0, rod), x1, rodY(x1, rod), 1, 2.1);
        }
      }
      for (let i = 0; i < count; i += 1) {
        const [px, py, , h] = PLACES[i];
        put(px, rodY(px, RODS[HANGS[i]]), px, py - h, 0.75, 0.9);
      }
      const joint = (hx: number, upper: number, lower: number) => put(hx, rodY(hx, RODS[upper]), hx, rodY(hx, RODS[lower]), 0.75, 0.9);
      joint(-259, 2, 0);
      joint(267, 2, 1);
      joint(6, 2, 3);
      // The cable comes from behind the panel over this window and is never seen above it.
      put(6, -60, 6, rodY(6, RODS[2]), 0.75, 0.9);
      return at;
    },
    get moving() {
      return restless > 0;
    },
  };
}
