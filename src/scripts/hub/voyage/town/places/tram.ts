// Inside the tram, looking across the aisle through three windows. The town goes by, the tram stands a while in its yard, and
// goes round again. After the last run it sleeps there without lamps, and a cat has a seat to itself.

import { chance, crowd, momentAt, TRAM_EVERY_S, type Post } from "../town-core";
import type { PlaceModule, Stage } from "../types";

const HILLS = 1;
const HOUSES = 2;
const NEAR = 3;
const INSIDE = 4;
const RAIL = 5;
const FRONT = 6;

/** The seconds of a round: it comes to a stand, sets off, and needs as long to reach its pace as to lose it. */
const STANDS = 28;
const LEAVES = 54;
const EASE = 14;
const MOVING = TRAM_EVERY_S - LEAVES + STANDS;
/** Seconds at full pace that would cover a round, and the way of each picture in it: whole widths, so the yard is always the same. */
const ROUND = MOVING - EASE;
const WIDTH = 1540;
const WAY = { hills: 280, houses: WIDTH, near: WIDTH * 2 } as const;

/** First and last hour of service, as in the town's plan. */
const LAST = 0.2;
const FIRST = 5.15;

const FEET = 244;
const AISLE = 250;
const WEST = 30;
const PACE = 26;
/** Where people sit: column, and whether they face left. The third is kept for those we know. */
const SEATS = [[106, false], [182, true], [224, false], [300, true], [342, false], [418, true]] as const;
const OURS = 2;
const PASSERS = ["p2", "p1", "p3", "p4"] as const;
/** Brass knobs on the backs of the seats on this side. */
const KNOBS = [15, 156, 371, 538] as const;
/** Pictures of the carriage lie side by side: by day, with lamps, asleep. */
const LOOK = { day: 0, lit: 560, asleep: 1120 } as const;
const STRAPS = [112, 146, 178, 230, 262, 296, 348, 380, 412] as const;

const timeOf = (s: Stage, hour: number) => s.t + (hour - s.m.hour) * 3600;
/** The next moment at or after `t` that is `at` seconds into a round. */
const next = (t: number, at: number) => Math.ceil((t - at) / TRAM_EVERY_S) * TRAM_EVERY_S + at;

/** Way covered `x` seconds into a gentle start of EASE seconds, and the pace then. */
const start = (x: number) => EASE * ((x / EASE) ** 3 - (x / EASE) ** 4 / 2);
const pace = (x: number) => (x / EASE) ** 2 * (3 - (2 * x) / EASE);

interface Ride {
  asleep: boolean;
  /** Whole rounds, seconds at full pace since the last stand, pace from 0 to 1, and how hard it pulls (+) or brakes (-). */
  round: number;
  gone: number;
  pace: number;
  pull: number;
}

function ride(s: Stage): Ride {
  const last = next(timeOf(s, LAST), STANDS);
  const first = next(timeOf(s, FIRST), LEAVES);
  const round = Math.floor((s.t - LEAVES) / TRAM_EVERY_S);
  const asleep = s.t > last + 40 && s.t < first - 50;
  if (s.t >= last && s.t < first) return { asleep, round: Math.floor((last - LEAVES) / TRAM_EVERY_S), gone: ROUND, pace: 0, pull: 0 };
  const x = s.t - LEAVES - round * TRAM_EVERY_S;
  const bell = (y: number) => 4 * (y / EASE) * (1 - y / EASE);
  if (x < EASE) return { asleep, round, gone: start(x), pace: pace(x), pull: bell(x) };
  if (x < MOVING - EASE) return { asleep, round, gone: x - EASE / 2, pace: 1, pull: 0 };
  if (x < MOVING) return { asleep, round, gone: ROUND - start(MOVING - x), pace: pace(MOVING - x), pull: -bell(MOVING - x) };
  return { asleep, round, gone: ROUND, pace: 0, pull: 0 };
}

/** A person at twice the usual size, from the place's own sheet; x and y are the point where they stand or sit. */
function person(s: Stage, name: string, frame: number, x: number, y: number, flip = false, shade: 0 | 1 = 0): void {
  const { props, anchors } = s.data as { props: Record<string, number[]>; anchors: Record<string, number> };
  const picture = `${name}${frame}`;
  const at = props[picture];
  if (at) s.prop(INSIDE, picture, Math.round(x) - (flip ? at[2] - 1 - anchors[picture] : anchors[picture]), y - at[3] + 1, flip, shade);
}

/** Along the aisle to a seat or back to the door at the left end; true once there. */
function walk(s: Stage, who: string, from: number, to: number, seconds: number): boolean {
  if (seconds < 0) return false;
  const gone = seconds * PACE;
  if (gone >= Math.abs(to - from)) return true;
  person(s, `${who}.walk`, Math.floor(s.t * 6) % 6, from + Math.sign(to - from) * gone, AISLE, to < from);
  return false;
}

/** Seats each of the four unnamed passengers may take; no two of them ever want the same one. */
const HABITS = [[0], [1], [3, 5], [4, OURS]] as const;
/** The seat of an unnamed passenger in a round, or null. Everybody stays aboard for two rounds or more. */
function seatOf(one: number, round: number): number | null {
  const stay = 2 + one;
  const block = Math.floor(round / stay);
  const m = momentAt(block * stay * TRAM_EVERY_S * 1000);
  const { hour } = momentAt(round * TRAM_EVERY_S * 1000);
  if ((hour > 0.08 && hour < FIRST) || chance(block, one, 1) > 0.05 + 0.75 * crowd(m)) return null;
  const ours = (m.hour > 4.8 && m.hour < 6.4) || (m.hour > 10.2 && m.hour < 11.7) || (m.hour > 18.4 && m.hour < 19.6);
  const seats = HABITS[one];
  return ours ? seats[0] : seats[Math.floor(chance(block, one, 2) * seats.length)];
}

function passengers(s: Stage): void {
  const round = Math.floor(s.t / TRAM_EVERY_S);
  const at = s.t - round * TRAM_EVERY_S;
  PASSERS.forEach((who, one) => {
    const before = seatOf(one, round - 1);
    const now = seatOf(one, round);
    const sits = (seat: number) => person(s, `${who}.sit`, Math.floor(s.t * 0.6 + seat) % 2, SEATS[seat][0], FEET, SEATS[seat][1]);
    const up = STANDS + 3 + one * 0.9;
    if (before !== null && (before === now || at < up)) return sits(before);
    const from = before === null ? WEST : SEATS[before][0];
    const to = now === null ? WEST : SEATS[now][0];
    if (from !== to && walk(s, who, from, to, at - up) && now !== null) sits(now);
  });
}

/** Somebody we know: gets in at the first stand of their hour, sits in the middle, gets out at the last one. */
function rider(s: Stage, who: string, post: Post, pose: string, frames: number, fps: number): void {
  const enters = next(timeOf(s, post.from), STANDS + 6);
  const out = next(timeOf(s, post.to) - TRAM_EVERY_S - 12, STANDS + 4);
  const [x] = SEATS[OURS];
  if (s.t >= out) walk(s, who, x, WEST, s.t - out);
  else if (walk(s, who, WEST, x, s.t - enters)) person(s, `${who}.${pose}`, Math.floor(s.t * fps) % frames, x, FEET);
}

/** His back in the doorway to the front; he takes over from a colleague while the tram stands. */
function driver(s: Stage): void {
  const post = s.here("driver");
  if (!post && s.m.hour > 1) return;
  const settled = post ? Math.min(1, Math.max(0, (s.t - next(timeOf(s, post.from), STANDS + 6)) / 2.5)) : 1;
  if (settled > 0) person(s, "driver.back", Math.floor(s.t * 0.4) % 2, 464 + (1 - settled) * 44, 246);
}

/** Snow outside: it falls while the tram stands and streams past when it runs. */
function flakes(s: Stage, way: number): void {
  const many = Math.round(74 * s.weather.snow);
  for (let k = 0; k < many; k++) {
    const close = chance(k, 5) < 0.4;
    const x = 540 - ((((way * (close ? 1.25 : 0.8) + s.t * 3 + chance(k, 6) * 520) % 520) + 520) % 520);
    const y = 126 + ((s.t * (12 + 12 * chance(k, 7)) + chance(k, 8) * 84) % 84);
    s.box(close ? NEAR : HOUSES, x, y, close ? 2 : 1, close ? 2 : 1, close ? "white" : "mist");
  }
}

/** Leather straps on the brass rail; they lean when the tram pulls or brakes. */
function straps(s: Stage, { asleep, pace: speed, pull }: Ride): void {
  s.box(RAIL, 0, 132, 560, 2, asleep ? "slate" : "amber");
  s.box(RAIL, 0, 134, 560, 1, asleep ? "night" : "mauve");
  for (const x of KNOBS) s.box(FRONT, x, 236, 7, 4, asleep ? "indigo" : "amber");
  STRAPS.forEach((x, k) => {
    const sway = speed * 1.7 * Math.sin(s.t * 2.1 + k * 0.8) - pull * 3;
    for (let part = 0; part < 4; part++) s.box(RAIL, x + Math.round((sway * part) / 4), 135 + part * 3, 2, 3, asleep ? "night" : "plum");
    s.prop(RAIL, "grip", x - 1 + Math.round(sway), 146, false, asleep ? 2 : 0);
  });
}

export const place: PlaceModule = {
  planes: [{ depth: 0.3, picture: "hills" }, { depth: 0.5, picture: "houses" }, { depth: 0.75, picture: "near" }, { depth: 1, picture: "inside" }, { depth: 1.15 }, { depth: 1.7, picture: "front" }],
  sky: { top: 112, horizon: 160, path: [110, 430, 128], clouds: 300 },
  live(s) {
    const now = ride(s);
    const shift = (way: number) => now.round * way + (now.gone * way) / ROUND;
    const near = shift(WAY.near);
    const houses = shift(WAY.houses);
    s.scroll(HILLS, shift(WAY.hills));
    s.scroll(HOUSES, houses);
    s.scroll(NEAR, near);
    const lamps = s.lit(210) && !now.asleep;
    s.scroll(INSIDE, now.asleep ? LOOK.asleep : lamps ? LOOK.lit : LOOK.day);
    s.local(8, s.dark > 0.5);

    /** Column on the plate of a thing in one of the two nearer pictures. */
    const seen = (x: number, way: number) => ((((x - way + 200) % WIDTH) + WIDTH) % WIDTH) - 200;
    for (const [x, y] of s.data.smoke as [number, number][]) {
      const at = seen(x, houses);
      if (at > 60 && at < 500) s.smoke(HOUSES, at, y, { size: 3, seed: x, inks: ["mist", "haze"], strength: 0.4 + 0.6 * s.crowd });
    }
    // somebody waits in the yard for the other line
    const guest = Math.floor((s.t - 100) / TRAM_EVERY_S);
    for (let k = 0; k < 2; k++) if (chance(guest, k, 9) < s.crowd * 1.3) s.figure(HOUSES, PASSERS[Math.floor(chance(guest, k, 10) * 4)], "stand", seen(396 + k * 22, houses), 205, { flip: k === 1 });
    flakes(s, near);

    let halos = 0;
    for (const x of s.data.lamps as number[]) {
      const at = seen(x, near);
      if (at < 60 || at > 500 || !s.lit(200)) continue;
      if (halos++ < 2) s.halo(NEAR, { x: at + 1, y: 141, r: 20, strength: 0.32 });
      if (lamps || !now.asleep) for (const half of [0, 25]) {
        const strip = Math.floor((at - 80 + half) / 50);
        if (strip >= 0 && strip < 8) s.local(strip, true);
      }
    }
    if (lamps) for (const x of [122, 275, 428]) s.halo(INSIDE, { x: x + 0.5, y: 92, r: 34, strength: 0.2 });

    if (now.asleep) {
      if (s.m.hour > 0.7 && s.m.hour < 5) s.prop(INSIDE, `cat${s.t % 4.4 < 1.8 ? 1 : 0}`, 222, 208);
    } else {
      passengers(s);
      const girl = s.here("girl");
      const writer = s.here("writer");
      if (girl) rider(s, "girl", girl, girl.act === "doze" ? "doze" : "sit", 2, 0.6);
      if (writer) rider(s, "writer", writer, "write", 4, 1.5);
      driver(s);
    }
    straps(s, now);
  },
};
