// The writer's rented room under the roof: a desk below a wide window, one lamp, too many books, and the town in the snow outside.

import { chance, isFireworks, momentAt, whereIs, type Post } from "../town-core";
import type { PlaceModule, Stage } from "../types";

const TOWN = 1;
const AIR = 2;
const LEDGE = 3;
/** Carries the daylight, and after it everything that moves in the room. */
const INNER = 5;

/** The place's own circuits. */
const DAY_NEAR = 0;
const DAY_MID = 1;
const DAY_FAR = 2;
const STOVE = 3;

const FLOOR = 212;
/** Columns where the writer spends the day. */
const DESK = 262;
const STOOL = 336;
const GLASS = 334;
const BED = 176;
const DOOR = 451;
const WALK = 13;
const WAY_S = 16;

/** Picks the look of a thing: by day, in lamp light, in the dark. */
type Look = 0 | 1 | 2;
const lookOf = (s: Stage): Look => (s.lit(207) && s.dark > 0.1 ? 1 : s.m.hour > 16.75 || s.m.hour < 6.9 ? 2 : 0);

const CRUMPLED: readonly (readonly [x: number, y: number])[] = [
  [283, 219], [236, 221], [312, 214], [243, 226], [319, 222], [207, 219], [294, 236], [352, 219], [228, 240], [196, 233], [335, 233], [376, 224], [214, 246], [361, 240],
];

/** Pages thrown away: one more every little while of the night; swept up when he comes home at noon. */
function crumpledPages(s: Stage, look: Look): void {
  const { hour } = s.m;
  const early = 5;
  const many = hour < 3.4 ? early + Math.floor(hour * 2.7) : hour < 12.6 ? CRUMPLED.length : hour < 14 ? 0 : hour < 18.6 ? 1 : 1 + Math.floor((hour - 18.6) * 0.8);
  CRUMPLED.slice(0, many).forEach(([x, y], n) => s.prop(INNER, `ball${"abc"[n % 3]}${look}`, x, y));
}

const spotOf = (act: string): number => (act === "window" ? GLASS : act === "noodles" ? STOOL : act === "sleep" ? BED : DESK);

/** Where he was a moment before this act began, or the door when he comes from outside. */
function cameFrom(s: Stage, post: Post): number {
  const start = s.t * 1000 - (s.m.hour - post.from) * 3600e3 - 60e3;
  const before = whereIs("writer", momentAt(start));
  return before.place === "room" ? spotOf(before.act) : DOOR;
}

/** From behind at the desk; the chair stands before his back. */
function atDesk(s: Stage, shape: "back" | "lean" | "down", look: Look, dx = 0, dy = 0): void {
  s.prop(INNER, `${shape}${look}`, DESK - 9 + dx, FLOOR - 28 + dy);
  s.prop(INNER, `chair${look}`, DESK - 9, FLOOR - 9);
}

function writing(s: Stage, look: Look): void {
  const { f, r } = s.beat(13, 31);
  // Now and then he stops, leans back and looks for the word.
  if (r < 0.24) return atDesk(s, "lean", look, 0, f > 0.5 ? 1 : 0);
  const stroke = Math.floor(s.t * 2.2) % 6;
  atDesk(s, "back", look, 0, stroke === 4 ? 1 : 0);
  if (r < 0.9) s.prop(INNER, "pen", DESK + 9 + [0, 1, 1, 2, 3, 3][stroke], FLOOR - 29 + (stroke % 2));
}

function writer(s: Stage, look: Look): void {
  const post = s.here("writer");
  const empty = () => s.prop(INNER, `chair${look}`, DESK - 9, FLOOR - 9);
  if (!post) return empty();
  const shade = look === 2 ? 2 : 0;
  const since = (s.m.hour - post.from) * 3600;
  const left = (post.to - s.m.hour) * 3600;
  const next = whereIs("writer", momentAt(s.t * 1000 + left * 1000 + 60e3));
  const m = { size: "m", shade } as const;
  const stand = (pose: string, x: number, flip = false) => {
    empty();
    s.figure(INNER, "writer", pose, x, FLOOR + 3, { ...m, flip });
  };

  if (isFireworks(s.m) || (s.m.month === 12 && s.m.date === 31 && s.m.hour > 23.93)) return stand("window", 281);
  // On his way out.
  if (next.place !== "room" && left < WAY_S) {
    const x = Math.min(DOOR, spotOf(post.act) + (WAY_S - left) * WALK);
    if (x > DOOR - 14) s.prop(INNER, `open${look}`, 441, 163);
    if (x < DOOR) stand("walk", x);
    else empty();
    return;
  }
  const from = cameFrom(s, post);
  const to = spotOf(post.act);
  const gone = since * WALK;
  if (gone < Math.abs(to - from)) {
    const x = from + Math.sign(to - from) * gone;
    if (from === DOOR && gone < 16) s.prop(INNER, `open${look}`, 441, 163);
    return stand("walk", x, to < from);
  }

  switch (post.act) {
    case "sleep": {
      const breath = (s.t % 4.6) / 4.6;
      s.prop(INNER, `head${look}`, 104, 199);
      s.prop(INNER, `${breath > 0.1 && breath < 0.48 ? "breath" : "sleep"}${look}`, 116, 195);
      return empty();
    }
    case "nap":
      return atDesk(s, "down", look, 0, (s.t % 4.4) / 4.4 < 0.45 ? 0 : 1);
    case "noodles":
      s.prop(INNER, `stool${look}`, STOOL - 6, FLOOR - 4);
      stand("noodles", STOOL, true);
      return s.smoke(INNER, STOOL - 8, FLOOR - 16, { size: 3, pace: 0.11, inks: look === 1 ? ["cream", "peach"] : ["white", "mist"], strength: 0.8 });
    case "window":
      return stand("window", GLASS);
    case "think": {
      // Some thoughts need the window.
      const { f, r } = s.beat(70, 33);
      if (r < 0.4) {
        const out = Math.min(1, (f * 70 * WALK) / (GLASS - DESK));
        const back = Math.min(1, ((1 - f) * 70 * WALK) / (GLASS - DESK));
        if (out < 1) return stand("walk", DESK + (GLASS - DESK) * out);
        if (back < 1) return stand("walk", DESK + (GLASS - DESK) * back, true);
        return stand("window", GLASS);
      }
      return atDesk(s, "lean", look, 0, f % 0.1 > 0.05 ? 1 : 0);
    }
    default:
      return writing(s, look);
  }
}

/** Around nine in the evening somebody black sits down on the ledge and looks in. */
function cat(s: Stage): void {
  const { hour, day } = s.m;
  const from = 20.62 + 0.15 * chance(day, 91);
  if (hour < from || hour > from + 0.85) return;
  const inn = Math.min(1, (hour - from) * 240);
  const out = Math.min(1, (from + 0.85 - hour) * 240);
  if (inn < 1) return s.figure(LEDGE, "cat", "walk", 345 - 37 * inn, 183, { size: "m", flip: true });
  if (out < 1) return s.figure(LEDGE, "cat", "walk", 308 + 37 * (1 - out), 183, { size: "m" });
  const { f, r } = s.beat(6, 41);
  s.prop(LEDGE, f < 0.05 ? "cat2" : r < 0.4 && Math.floor(s.t * 2) % 2 ? "cat1" : "cat0", 301, 169);
}

/** The sun comes through the window and crosses the floor, and in the afternoon the bed. */
function sun(s: Stage): void {
  const { hour } = s.m;
  if (hour < 8.4 || hour > 15.9 || s.weather.snow > 0.5) return;
  const n = Math.min(14, Math.floor(((hour - 8.4) / 7.5) * 15));
  s.prop(INNER, `sun${n}`, (s.data.sunX as number[])[n], 212);
}

/** The church keeps the real time. */
function churchClock(s: Stage): void {
  const [x, y] = s.data.clock as [number, number];
  s.ray(TOWN, x + 0.5, y + 0.5, { angle: ((s.m.hour % 1) - 0.25) * Math.PI * 2, length: 2.4, paint: "ink" });
  s.ray(TOWN, x + 0.5, y + 0.5, { angle: ((s.m.hour % 12) / 12 - 0.25) * Math.PI * 2, length: 1.5, paint: "ink" });
}

export const place: PlaceModule = {
  planes: [{ depth: 0.45, picture: "far" }, { depth: 0.62 }, { depth: 0.86, picture: "ledge" }, { depth: 1, picture: "room" }, { depth: 1, picture: "day" }, { depth: 1.5, picture: "near" }],
  sky: { top: 74, horizon: 142, path: [216, 344, 116], clouds: null },
  live(s) {
    const { hour } = s.m;
    const [cx, cy] = s.data.chimney as [number, number];
    const look = lookOf(s);
    const home = s.here("writer");
    s.local(DAY_NEAR, hour > 6.9 && hour < 16.75);
    s.local(DAY_MID, hour > 7.3 && hour < 16.55);
    s.local(DAY_FAR, hour > 7.7 && hour < 16.35);
    const embers = home !== null || hour < 4.5;
    s.local(STOVE, embers);

    s.fireworks(TOWN, { left: 226, right: 336, top: 106, ground: 150 });
    churchClock(s);
    s.snow(AIR, { share: 2.2, left: 200, right: 360, top: 96, bottom: 190 });
    s.smoke(LEDGE, cx, cy, { size: 6, pace: 0.07, inks: ["white", "mist"], strength: 0.9 });
    cat(s);

    sun(s);
    if (look === 2 && home?.act === "sleep" && s.weather.snow < 0.7) s.prop(INNER, "moon", s.data.moonX as number, 212);
    crumpledPages(s, look);
    if (home && (home.act === "noodles" || s.beat(240, 51).r < 0.3)) s.smoke(INNER, 366, 181, { size: 4, pace: 0.12, inks: look === 0 ? ["white", "mist"] : ["mist", "peri"], strength: 0.8 });
    writer(s, look);

    if (s.lit(207) && look === 1) {
      s.halo(INNER, { x: 236, y: 181, r: 46, strength: 0.3, tint: [1, 0.74, 0.4] });
      s.halo(INNER, { x: 250, y: 190, r: 110, strength: 0.1, tint: [1, 0.66, 0.36] });
    }
    if (embers && look !== 0) {
      const tongue = Math.floor(s.beat(0.7, 3).r * 3);
      s.box(INNER, 365, 199 - tongue, 3, 2 + tongue, "cream");
    }
    if (embers && look !== 0) s.halo(INNER, { x: 366, y: 199, r: 22, strength: 0.2, tint: [1, 0.5, 0.22] });
  },
};
