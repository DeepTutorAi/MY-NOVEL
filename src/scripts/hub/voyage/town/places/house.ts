// The apartment house across the street, seen from the window opposite. Thirteen windows, a flower shop and a front door; behind
// every window somebody lives by the clock. The tables below say from which hour on a room is lit and who does what in it.

import { chance, isFireworks, weatherAt, whereIs, type Moment, type Person, type Post } from "../town-core";
import type { PlaceModule, Stage } from "../types";

const ROOMS = 2;
const FRONT = 3;
const STREET = 4;
const AIR = 5;
const NEAR = 6;

/** The place's own circuits: sky on the glass, stairs, caretaker, light of rockets on both wings, footprints. */
const DAY = 0;
const STAIRS = 1;
const CARETAKER = 2;
const FLASH = [3, 4] as const;
const STEPS = 5;
const SHOPS = 202;
const FIRST_LAMP = 220;
const BULBS = 250;

const WIN = { w: 42, h: 27 };
/** A room is painted this much wider than its window. */
const PAD = 4;
/** Feet stand this far under the lower edge of the window. */
const FLOOR = 4;
const PAVEMENT = 246;
const NIGHTFALL = 17.4;
const DAYBREAK = 7.2;

// ---------------------------------------------------------------- the language of the tables

type Room = "student" | "empty" | "girl" | "old" | "plants" | "driver" | "baker" | "tv" | "kid" | "family" | "seam" | "pair" | "train";
/** "off" is the dark room or, by day, the room without its lamp. */
type Light = "off" | "lamp" | "small" | "tv";
/** A pose and the column in the window where it is held; "<" turns the figure to the left. */
type Spot = readonly [pose: string, x: number, turn?: "<"];
/** Who, how many seconds they stay at one spot, and the spots they choose from. One spot: they stay there. */
type Act = readonly [who: string, stay: number, ...spots: Spot[]];
type Line = readonly [from: number, light: Light, ...acts: Act[]];
type Day = readonly Line[];

/** Beside the window, out of sight. */
const AWAY_L = -14;
const AWAY_R = WIN.w + 14;
const NOBODY: Day = [[0, "off"]];

/** Frames per second of the poses that move, and the frames they have. */
const LOOPS: Record<string, readonly [frames: number, fps: number]> = {
  walk: [2, 3.4], work: [2, 1.6], mug: [2, 0.22], eat: [2, 0.45], knit: [2, 1.7], cheer: [2, 1.4], back: [2, 0.7], up: [2, 0.6], roller: [3, 1.5], dance: [2, 1.1], cello: [3, 1.3],
};

const on = (m: Moment, month: number, date: number) => m.month === month && m.date === date;
const lastNight = (m: Moment) => on(m, 12, 31) && m.hour > 19;
/** The night that began yesterday was the last of the year. */
const firstHours = (m: Moment) => on(m, 1, 1) && m.hour < 4;
const theHour = (m: Moment) => (on(m, 12, 31) && m.hour > 23.9) || (on(m, 1, 1) && m.hour < 0.34);
/** A habit that comes on some days only. */
const some = (m: Moment, share: number, seed: number) => chance(m.day, seed, 88) < share;
const christmas = (m: Moment) => m.month === 12 && (m.date === 24 || m.date === 25);

// ---------------------------------------------------------------- who lives here

/** The rooms of people nobody meets elsewhere. */
const HABITS: Record<Exclude<Room, "girl" | "driver" | "baker" | "kid" | "family">, (m: Moment) => Day> = {
  // The old couple: breakfast, the paper, tea at four; on some evenings, at nine, they dance.
  old: (m) => [
    [0, "off"],
    [6.1, "lamp", ["oldwoman", 25, ["work", 12, "<"], ["stand", 22]]],
    [7.4, "lamp", ["oldman", 40, ["mug", 27, "<"], ["stand", 30, "<"]], ["oldwoman", 30, ["mug", 14], ["work", 13, "<"]]],
    [8.8, "off", ["oldman", 90, ["read", 26], ["nap", 26]], ["oldwoman", 45, ["work", 13, "<"], ["stand", AWAY_L], ["knit", 14]]],
    [11.8, "off"],
    [14, "off", ["oldman", 60, ["nap", 26]]],
    [15.6, "lamp", ["oldman", 40, ["mug", 27, "<"], ["sit", 27, "<"]], ["oldwoman", 45, ["knit", 13], ["mug", 14]]],
    [18.2, "lamp", ["oldwoman", 35, ["knit", 13], ["stand", AWAY_L]], ["oldman", 70, ["read", 27, "<"], ["front", 24]]],
    ...(some(m, 0.55, 1) || christmas(m) || lastNight(m)
      ? ([[21, "lamp", ["olds", 60, ["dance", 21]]], [21.7, "small", ["olds", 60, ["dance", 21]]]] as const)
      : ([[21, "lamp", ["oldwoman", 60, ["knit", 13]], ["oldman", 60, ["nap", 27, "<"]]]] as const)),
    [22.3, "small", ["oldman", 40, ["stand", 28, "<"], ["mug", 26, "<"]]],
    [22.6, lastNight(m) ? "small" : "off", ...(lastNight(m) ? ([["oldman", 60, ["sit", 27, "<"]], ["oldwoman", 60, ["knit", 13]]] as const) : [])],
  ],
  // The woman with the plants waters them morning and evening.
  plants: (m) => [
    [0, "off"],
    [7, "lamp", ["gardener", 22, ["mug", 21], ["can", 10, "<"], ["can", 24]]],
    [8.3, "off", ["gardener", 30, ["can", 24], ["can", 12, "<"], ["stand", AWAY_L], ["front", 20]]],
    [9.5, "off"],
    [12.2, "off", ["gardener", 50, ["mug", 20], ["read", 18]]],
    [13.4, "off"],
    [16.6, "lamp", ["gardener", 26, ["can", 24], ["can", 10, "<"], ["work", 24], ["stand", AWAY_L]]],
    [18, "lamp", ["gardener", 55, ["read", 16], ["mug", 17], ["work", 24]]],
    [some(m, 0.4, 2) ? 20.4 : 22, lastNight(m) ? "lamp" : "off", ...(lastNight(m) ? ([["gardener", 40, ["mug", 18], ["front", 20]]] as const) : [])],
  ],
  // The man who falls asleep before the television.
  tv: (m) => [
    ...(some(m, 0.45, 3) ? ([[0, "tv", ["viewer", 60, ["nap", 29, "<"]]], [0.6, "off"]] as const) : ([[0, "off"]] as const)),
    [7.8, "lamp", ["viewer", 26, ["mug", 21], ["stand", AWAY_R]]],
    [8.6, "off"],
    [16.9, "lamp", ["viewer", 40, ["mug", 22, "<"], ["stand", AWAY_R]]],
    [17.7, "tv", ["viewer", 80, ["sit", 29, "<"]]],
    [19, "lamp", ["viewer", 40, ["stand", 21, "<"], ["mug", 24, "<"], ["stand", AWAY_R]]],
    [19.4, "tv", ["viewer", 80, ["sit", 29, "<"]]],
    [22.2, "tv", ["viewer", 60, ["nap", 29, "<"]]],
    [some(m, 0.45, 4) || lastNight(m) ? 24 : 23.3, "off"],
  ],
  // The student plays in the late morning and before supper; reads until midnight.
  student: (m) => [
    ...(some(m, 0.6, 5) ? ([[0, "small", ["student", 60, ["read", 17]]], [0.8, "off"]] as const) : ([[0, "off"]] as const)),
    [8.7, "off", ["student", 30, ["mug", 18], ["stand", 26], ["front", 16]]],
    [10, "off", ["student", 60, ["cello", 15]]],
    [11.5, "off", ["student", 60, ["read", 16], ["mug", 18]]],
    [12.8, "off"],
    [16.6, "lamp", ["student", 60, ["cello", 15]]],
    [18.1, "lamp", ["student", 40, ["mug", 17], ["stand", AWAY_L], ["read", 16]]],
    [19.6, "lamp", ["student", 60, ["cello", 15]]],
    [21, "lamp", ["student", 60, ["read", 16], ["mug", 17], ["read", 16]]],
    [23, "small", ["student", 60, ["read", 17]]],
  ],
  // Nobody lives here yet. A painter comes on working days; at the turn of the year the new tenants stand among their boxes.
  empty: (m) => {
    if (on(m, 12, 31) || m.month === 1) {
      return [
        [0, m.month === 1 ? "small" : "off", ...(m.month === 1 ? ([["guest1", 60, ["mug", 13]], ["guest2", 60, ["mug", 27, "<"]]] as const) : [])],
        [1.2, "off"],
        [9, "off", ["guest1", 30, ["walk", AWAY_L], ["stand", 14], ["mug", 24, "<"]], ["guest2", 34, ["front", 20], ["stand", AWAY_L]]],
        [12, "off"],
        [16.8, "small", ["guest1", 30, ["stand", 14], ["mug", 25, "<"], ["stand", AWAY_L]], ["guest2", 34, ["stand", 28, "<"], ["front", 20]]],
      ];
    }
    const rest = christmas(m);
    if (rest) return NOBODY;
    return [
      [0, "off"],
      [8.6, "lamp", ["painter", 40, ["roller", 18], ["roller", 25], ["stand", 12, "<"]]],
      [12, "off", ["painter", 60, ["mug", 14]]],
      [12.7, "off"],
      [13.2, "off", ["painter", 40, ["roller", 20], ["roller", 14], ["roller", 26]]],
      [15.8, "lamp", ["painter", 40, ["roller", 22], ["roller", 15]]],
      [17.2, "off"],
    ];
  },
  // The seamstress has a dress to finish before the holidays.
  seam: (m) => [
    [0, "off"],
    [8.4, "lamp", ["seamstress", 50, ["work", 17], ["work", 17], ["work", 14, "<"]]],
    [12, "off", ["seamstress", 60, ["eat", 14], ["front", 13]]],
    [13, "off", ["seamstress", 50, ["work", 17], ["work", 14, "<"], ["stand", AWAY_R]]],
    [15.9, "lamp", ["seamstress", 55, ["work", 17], ["work", 17], ["work", 14, "<"]]],
    [18.8, "off"],
    [20, "lamp", ["seamstress", 55, ["work", 17], ["mug", 15], ["work", 17]]],
    [some(m, 0.5, 6) ? 22.9 : 21.6, "small", ["seamstress", 60, ["work", 17]]],
    [some(m, 0.5, 6) ? 23.6 : 22.4, lastNight(m) ? "small" : "off", ...(lastNight(m) ? ([["seamstress", 50, ["mug", 15], ["front", 13]]] as const) : [])],
  ],
  // The young pair: out all day, long evenings on the sofa; on the 31st the whole house comes to them.
  pair: (m) => {
    const party = [["pair", 45, ["dance", 20]], ["guest3", 28, ["mug", 34, "<"], ["cheer", 31]], ["guest4", 34, ["mug", 6], ["stand", 9]]] as const;
    if (firstHours(m)) return [[0, "lamp", ...party], [2.4, "small", ["pair", 60, ["dance", 21]]], [2.7, "off"]];
    return [
      [0, "off"],
      [7.1, "lamp", ["he", 24, ["mug", 21], ["stand", AWAY_R]], ["she", 28, ["stand", 28, "<"], ["mug", 30, "<"], ["stand", AWAY_R]]],
      [8.3, "off"],
      [17.5, "lamp", ["she", 34, ["mug", 19], ["read", 22], ["stand", AWAY_R]]],
      [18.4, "lamp", ["she", 60, ["read", 20]], ["he", 40, ["mug", 33, "<"], ["stand", AWAY_R], ["front", 30]]],
      ...(lastNight(m)
        ? ([[20, "lamp", ...party]] as const)
        : ([[20.6, "lamp", ["she", 70, ["sit", 20], ["mug", 20]], ["he", 70, ["read", 29, "<"], ["sit", 29, "<"]]], [22.2, "small", ["she", 90, ["sit", 20]], ["he", 90, ["sit", 28, "<"]]], [some(m, 0.4, 7) ? 23.7 : 23, "off"]] as const)),
    ];
  },
  // The man with the railway: the train runs in the afternoon and after supper.
  train: (m) => [
    [0, "off"],
    [9.6, "off", ["railman", 40, ["mug", 16], ["work", 18]]],
    [11, "off"],
    [15, "lamp", ["railman", 45, ["work", 15], ["stand", 22, "<"], ["front", 21]]],
    [18, "off"],
    [19, "lamp", ["railman", 45, ["work", 15], ["front", 20], ["mug", 24, "<"]]],
    [lastNight(m) ? 24 : some(m, 0.5, 8) ? 22.5 : 21.5, "off"],
  ],
};

/** The baker gets up this many hours before she has to be in the bakery: at half past two. */
const UP_BEFORE = 0.3;

/** The rooms of the people of the town: what they do at home follows their own plans. */
function atHome(room: Room, m: Moment): Day {
  if (room === "driver") {
    const { place, act, from } = whereIs("driver", m);
    if (place || act === "work") return NOBODY;
    if (act === "sleep") return [[from, "lamp", ["driver", 14, ["back", 7], ["mug", 17], ["stand", 14, "<"]]], [from + 0.25, "off"]];
    return m.hour < 11 ? [[from, "off", ["driver", 30, ["front", 15], ["stand", 9, "<"]]], [9.5, "lamp", ["driver", 45, ["eat", 13], ["eat", 13], ["mug", 15]]]] : [[from, "off", ["driver", 60, ["read", 13], ["mug", 14], ["front", 14]]], [14.8, "off", ["driver", 14, ["back", 7]]]];
  }
  if (room === "baker") {
    const { place, act, from, to } = whereIs("baker", m);
    if (place) return NOBODY;
    if (act === "sleep") {
      if (m.hour > 12) return [[from, "small", ["baker", 20, ["stand", 17, "<"], ["mug", 16]]], [from + 0.3, "off"]];
      return [[0, "off"], [to - UP_BEFORE, "lamp", ["baker", 40, ["mug", 16], ["stand", 14, "<"], ["mug", 18]]]];
    }
    return [[from, "off", ["baker", 40, ["mug", 16], ["work", 13, "<"]]], [12.8, "off", ["baker", 90, ["knit", 17]]], [15.8, "lamp", ["baker", 60, ["knit", 17], ["mug", 16], ["work", 13, "<"]]]];
  }
  if (room === "girl") {
    const { place, act } = whereIs("girl", m);
    if (place || act !== "home") return NOBODY;
    return [[0, "lamp", ["girl", 22, ["mug", 18], ["stand", 20], ["back", 29]]]];
  }
  const kid = whereIs("kid", m);
  const kidHome = !kid.place;
  const story = christmas(m) ? 21.1 : 20.95;
  if (room === "kid") {
    if (!kidHome) return NOBODY;
    if (kid.act === "sleep") return m.hour > 12 ? [[kid.from, "lamp", ["mother", 60, ["read", 24]]], [story, "small"]] : [[0, "small"], [7.1, "off"]];
    // When it snows the kid does not leave the glass.
    const watching: readonly Act[] | null = weatherAt(m).snow > 0.3 ? [["child", 60, ["front", 17]]] : null;
    return [
      [0, "off"],
      [8.32, "off", ["child", 14, ["stand", 14, "<"], ["up", 13, "<"]]],
      [11.7, "off", ...(watching ?? ([["child", 24, ["front", 17], ["stand", 15, "<"], ["sit", 14, "<"]]] as const))],
      [12.2, "off"],
      [13, "off", ...(watching ?? ([["child", 30, ["front", 17], ["sit", 14, "<"], ["up", 13, "<"]]] as const))],
      [14.2, "off"],
      [19.6, "lamp", ...(watching ?? ([["child", 16, ["stand", 15, "<"], ["up", 13, "<"], ["front", 17], ["cheer", 18]]] as const))],
      [20.2, "lamp", ["sleepy", 20, ["stand", 14, "<"], ["front", 17]]],
    ];
  }
  const child = (...spots: Spot[]): readonly Act[] => (kidHome ? [["child", 40, ...spots]] : []);
  const late = lastNight(m);
  return [
    [0, "off"],
    [6.5, "lamp", ["mother", 26, ["back", 15], ["mug", 20], ["work", 13]]],
    [7.6, "lamp", ["mother", 34, ["back", 20], ["mug", 19]], ["father", 50, ["eat", 31, "<"], ["read", 31, "<"]], ...child(["eat", 7])],
    [8.3, "lamp", ["mother", 24, ["work", 14], ["stand", AWAY_L]]],
    [8.8, "off"],
    [11.4, "off", ["mother", 24, ["back", 15], ["back", 24]]],
    [12.2, "lamp", ["mother", 40, ["eat", 31, "<"]], ...child(["eat", 7])],
    [12.9, "off"],
    [17, "lamp", ["mother", 26, ["back", 15], ["back", 24], ["work", 13]]],
    [18.9, "lamp", ["father", 50, ["eat", 31, "<"]], ["mother", 40, ["front", 19], ["back", 20], ["front", 20]], ...child(["eat", 7])],
    [19.6, "lamp", ["father", 34, ["mug", 27, "<"], ["read", 31, "<"]], ["mother", 26, ["work", 13], ["back", 18]]],
    [20.6, "lamp", ["father", 70, ["read", 31, "<"]]],
    [22.1, late ? "lamp" : "off", ...(late ? ([["father", 40, ["mug", 27, "<"], ["read", 31, "<"]], ["mother", 40, ["mug", 13], ["front", 19]]] as const) : [])],
  ];
}

/** Midnight of the new year: a light in every room and everybody at the glass. Some guests, for the people of the town stand on the quay. */
const MIDNIGHT: Record<Room, readonly Act[]> = {
  old: [["oldman", 9, ["front", 15], ["cheer", 15]], ["oldwoman", 60, ["front", 26]]],
  plants: [["gardener", 9, ["front", 21], ["cheer", 21]]],
  tv: [["viewer", 11, ["front", 18], ["cheer", 18]]],
  student: [["student", 8, ["cheer", 14], ["front", 14]]],
  empty: [["guest1", 60, ["front", 14]], ["guest2", 9, ["cheer", 25], ["front", 25]]],
  seam: [["seamstress", 60, ["front", 14]]],
  pair: [["he", 8, ["cheer", 8], ["front", 8]], ["she", 7, ["front", 19], ["cheer", 19]], ["guest3", 9, ["cheer", 32], ["front", 32]]],
  train: [["railman", 10, ["front", 20], ["cheer", 20]]],
  family: [["father", 9, ["front", 12], ["cheer", 12]], ["mother", 60, ["front", 24]]],
  kid: [["guest6", 60, ["front", 12]]],
  driver: [["guest4", 9, ["cheer", 13], ["front", 13]]],
  baker: [["guest5", 10, ["front", 19], ["cheer", 19]]],
  girl: [["guest7", 60, ["front", 27]]],
};

// ---------------------------------------------------------------- how a table becomes a picture

interface Scene {
  light: Light;
  acts: readonly Act[];
  /** Hours between which it lasts. */
  from: number;
  to: number;
}

function sceneOf(room: Room, m: Moment): Scene {
  if (theHour(m)) return { light: room === "empty" || room === "kid" || room === "old" ? "small" : "lamp", acts: MIDNIGHT[room], from: m.hour - 1, to: m.hour + 1 };
  const day = room === "girl" || room === "driver" || room === "baker" || room === "kid" || room === "family" ? atHome(room, m) : HABITS[room](m);
  let at = 0;
  while (at + 1 < day.length && day[at + 1][0] <= m.hour) at++;
  const [from, light, ...acts] = day[at];
  return { light, acts, from, to: day[at + 1]?.[0] ?? 25 };
}

/** Pixels walked in a second. */
const PACE = 9;

/** One person in a room: comes in, goes from spot to spot, leaves before the next line of the table begins. */
function perform(s: Stage, left: number, floor: number, [who, stay, ...spots]: Act, scene: Scene, shade: 0 | 1 | 2, seed: number): void {
  const pick = (n: number) => spots[Math.floor(chance(n, seed, 23) * spots.length)];
  const { n, f } = s.beat(stay, seed);
  const now = pick(n);
  const before = pick(n - 1);
  const since = (s.m.hour - scene.from) * 3600;
  const rest = (scene.to - s.m.hour) * 3600;
  let [pose, x, turn] = now;
  let left_ = turn === "<";
  const go = (from: number, to: number, seconds: number) => {
    const way = Math.abs(to - from);
    if (way < 1 || seconds * PACE >= way || seconds < 0) return;
    x = from + Math.sign(to - from) * seconds * PACE;
    left_ = to < from;
    pose = who === "pair" || who === "olds" ? pose : "walk";
  };
  const door = x < WIN.w / 2 ? AWAY_L : AWAY_R;
  if (scene.from > 0 && since < 8) go(door, x, since);
  else if (rest < 8) go(x, door, Math.max(0, 8 - rest));
  else go(before[1], x, f * stay);
  if (x <= AWAY_L + 1 || x >= AWAY_R - 1) return;
  if (pose === "dance") return dance(s, who, left + x, floor, shade, seed);
  person(s, ROOMS, who, pose, left + x, floor, left_, shade, seed);
}

/** Two who dance sway from side to side and turn round each other every few seconds. */
function dance(s: Stage, who: string, x: number, floor: number, shade: 0 | 1 | 2, seed: number): void {
  const { n, f } = s.beat(9, seed);
  const turning = f < 0.05;
  person(s, ROOMS, who, "dance", x + 2.4 * Math.sin(s.t * 0.7 + seed), floor, n % 2 === 0, shade, seed, turning ? 2 : undefined);
}

/** A figure of the house's own sheet; x and y are the point it stands on. */
function person(s: Stage, plane: number, who: string, pose: string, x: number, y: number, flip: boolean, shade: 0 | 1 | 2, shift = 0, frame?: number): void {
  const [frames, fps] = LOOPS[pose] ?? [1, 1];
  const name = `${who}.${pose}.${frame ?? Math.floor((s.t + shift * 0.37) * fps) % frames}`;
  const spot = (s.data.spots as Record<string, [number, number]>)[name];
  const size = (s.data.props as Record<string, number[]>)[name];
  if (spot) s.prop(plane, name, Math.round(x) - (flip ? size[2] - 1 - spot[0] : spot[0]), y - spot[1], flip, shade);
}

/** What lies and hangs in a room besides its furniture. */
function things(s: Stage, room: Room, x: number, y: number, scene: Scene, shade: 0 | 1 | 2): void {
  const { hour } = s.m;
  const put = (name: string, dx: number, dy: number) => s.prop(ROOMS, name, x + dx, y + dy, false, shade);
  if (room === "driver") {
    const { place, act, from } = whereIs("driver", s.m);
    const home = !place && act !== "work";
    if (home) {
      put("coat", 2, 4);
      put("cap", 8, 3);
    }
    put("bed", -9, 18);
    if (act === "sleep" && hour > from + 0.25) {
      s.prop(ROOMS, breath(s, 5) ? "bump" : "bump1", x - 9, y + 16, false, shade);
      put("nighthead", 3, 17);
    }
  }
  if (room === "baker") {
    const { place, act, from, to } = whereIs("baker", s.m);
    if (!place) put("hatwhite", 36, 4);
    put("bed", 24, 18);
    if (!place && act === "sleep" && (hour > 12 ? hour > from + 0.3 : hour < to - UP_BEFORE)) {
      s.prop(ROOMS, breath(s, 4.6) ? "bump" : "bump1", x + 24, y + 16, false, shade);
      put("pillowhead", 36, 17);
    }
  }
  if (room === "girl" && whereIs("girl", s.m).act === "home") put("rose", 37, 7);
  if (room === "kid") {
    const kid = whereIs("kid", s.m);
    if (!kid.place && kid.act === "sleep") {
      s.prop(ROOMS, breath(s, 4.2) ? "bump" : "bump1", x + 19, y + 19, true, shade);
      put("nighthead", 32, 14);
    }
  }
  if (room === "empty" && s.m.month === 1) put("boxes", 27, 20);
  if (room === "empty" && on(s.m, 12, 31)) put("boxes", 27, 20);
  if (room === "pair" && lastNight(s.m)) put("flags", 0, 0);
  if (room === "pair" && s.m.month === 1) put("flags", 0, 0);
  if (room === "family" || room === "pair") {
    const opened = s.m.month === 1 || s.m.date > 25 || (s.m.date === 25 && hour > 7.7);
    if (!opened && room === "pair") put("gifts", 9, 21);
    else if (s.m.month === 12 && s.m.date === 25 && hour < 12) put("wrap", 27, 25);
    const asleep = scene.light === "off" && (hour > 23.4 || hour < 5.5);
    if (!asleep) for (const [n, [dx, dy]] of ((s.data.bulbs as Record<string, [number, number][]>)[room] ?? []).entries()) if (s.lit(BULBS + (n % 4))) s.box(ROOMS, x + dx, y + dy, 1, 1, (["amber", "red", "aqua", "cream"] as const)[n % 4]);
  }
}

const breath = (s: Stage, seconds: number) => (s.t % seconds) / seconds < 0.5;

/** The painter gets a little farther every day; the wall is done on the last day of the year. */
function paintedWall(s: Stage, x: number, y: number, look: string): void {
  const { month, date, hour } = s.m;
  const days = month === 1 ? 1 : Math.min(1, Math.max(0, (date - 15 + Math.min(1, Math.max(0, (hour - 8.6) / 8.6))) / 16));
  const wide = Math.round(days * (WIN.w + PAD));
  const [paint, rim] = look === "lamp" ? (["aqua", "teal"] as const) : look === "day" ? (["teal", "deep"] as const) : (["deep", "night"] as const);
  s.box(ROOMS, x, y, wide, 22, paint);
  for (let k = 0; k < 6 && wide < WIN.w; k++) s.box(ROOMS, x + wide, y + k * 4 - 1, 1 + Math.floor(chance(k, date) * 4), 3, paint);
  s.box(ROOMS, x, y + 21, wide, 1, rim);
}

/** The little train on its board: along the front, out of sight, back along the wall. */
function railway(s: Stage, x: number, y: number, shade: 0 | 1 | 2): void {
  const lap = (s.t * 6) % 124;
  for (let n = 0; n < 4; n++) {
    const at = (lap - n * 6 + 124) % 124;
    if (at < 62) s.prop(ROOMS, n ? "wagon" : "engine", x - 8 + at, y + 17, false, shade);
  }
}

function drawRoom(s: Stage, room: Room, seed: number): void {
  const [x, y] = (s.data.holes as Record<Room, [number, number]>)[room];
  const scene = sceneOf(room, s.m);
  const bright = s.m.hour > DAYBREAK + chance(seed, 1) * 0.2 && s.m.hour < NIGHTFALL + chance(seed, 2) * 0.3;
  const flicker = s.beat(1.9, seed);
  const look = scene.light === "tv" ? (flicker.r < 0.55 ? "tv1" : "tv0") : scene.light === "off" ? (bright ? "day" : "dark") : scene.light;
  const shade = look === "lamp" || look === "tv1" ? 0 : look === "dark" ? 2 : 1;
  s.prop(ROOMS, `${room}.back.${look}`, x - PAD, y - PAD);
  if (room === "empty") paintedWall(s, x, y, look);
  things(s, room, x, y, scene, shade);
  scene.acts.forEach((act, n) => perform(s, x, y + WIN.h + FLOOR, act, scene, look === "small" ? 0 : shade, seed * 7 + n));
  s.prop(ROOMS, `${room}.over.${look}`, x - PAD, y - PAD);
  if (room === "family" && s.m.month === 12 && (s.m.date < 25 || (s.m.date === 25 && s.m.hour < 7.7))) s.prop(ROOMS, "gifts", x + 32, y + 21, false, shade);
  if (room === "train") railway(s, x, y, shade);
  if (room === "empty" && look === "small") candle(s, x + 22, y + 19);
  if (room === "family" && scene.acts.some(([, , [pose]]) => pose === "eat")) supper(s, x, y, shade);
  if (room === "girl" && whereIs("girl", s.m).act === "sleep") s.prop(ROOMS, "blind", x, y, false, bright ? 0 : 1);
  if (room === "plants" && s.m.hour > 8 && s.m.hour < 16.4) {
    const { r, f } = s.beat(75, 3);
    const pose = r < 0.45 ? "curl" : r < 0.8 ? "back" : "sit";
    s.figure(ROOMS, "cat", r > 0.9 && f < 0.05 ? "stretch" : pose, x + 8, y + 24, { size: "m" });
  }
  if (scene.light !== "off" && !bright) spill(s, x, y, scene.light);
}

const candle = (s: Stage, x: number, y: number): void => {
  s.prop(ROOMS, "candle", x, y);
  if (s.beat(0.3, 7).r > 0.7) s.box(ROOMS, x + 1, y - 1, 1, 1, "cream");
};

const supper = (s: Stage, x: number, y: number, shade: 0 | 1 | 2): void => {
  s.prop(ROOMS, "bowls", x + 13, y + 16, false, shade);
  s.smoke(ROOMS, x + 20, y + 15, { size: 2, pace: 0.16, inks: ["white", "white"], strength: 0.8 });
};

/** The light of a room lies on the snow of its sill. */
function spill(s: Stage, x: number, y: number, light: Light): void {
  const [paint, wide] = light === "tv" ? (["aqua", 34] as const) : light === "small" ? (["peach", 22] as const) : (["cream", 40] as const);
  const from = x + (WIN.w - wide) / 2;
  s.box(FRONT, from, y + WIN.h, wide, 1, paint);
  s.box(FRONT, from + 3, y + WIN.h + 1, wide - 6, 1, paint, true);
}

// ---------------------------------------------------------------- the ground floor and the street

const RESIDENTS: readonly Person[] = ["baker", "driver", "girl", "kid", "sweeper"];
const atHomeNow = ({ place, act }: Post) => !place && (act === "home" || act === "sleep");
/** Seconds on the pavement before somebody is out of sight, and the pace of it. */
const WALK_S = 22;
const WALK_PACE = 13;

/** Whoever of the town lives here comes and goes by the front door, at the hour of their plan. */
function comings(s: Stage): void {
  const [door, feet] = s.data.door as [number, number];
  let stairs = false;
  RESIDENTS.forEach((who, n) => {
    const post = whereIs(who, s.m);
    const home = atHomeNow(post);
    const since = (s.m.hour - post.from) * 3600;
    const rest = (post.to - s.m.hour) * 3600;
    const right = n % 2 === 0;
    const go = (gone: number, out: boolean) => {
      const walked = Math.max(0, gone - 2) * WALK_PACE;
      s.figure(FRONT, who, gone < 2 ? "stand" : "walk", door + (right ? walked : -walked), feet - (gone < 2 ? 4 : 0), { size: "m", flip: right !== out });
    };
    if (home) {
      if (since < 45 && post.from > 0) stairs = true;
      return;
    }
    if (post.from > 0 && since < WALK_S && atHomeNow(whereIs(who, { ...s.m, hour: post.from - 0.002 }))) {
      go(since, true);
      stairs = true;
    } else if (post.to < 24 && rest < WALK_S && atHomeNow(whereIs(who, { ...s.m, hour: post.to + 0.002 }))) go(rest, false);
    if (post.to < 24 && rest < 3) stairs = true;
  });
  s.local(STAIRS, stairs);
}

/** The flower shop: open from eight to eight; buckets stand outside while it is. */
function shop(s: Stage): void {
  const [x, y, , h] = s.data.shop as [number, number, number, number];
  const { hour } = s.m;
  const open = hour > 8 && hour < 20 && !on(s.m, 12, 25) && !on(s.m, 1, 1);
  const lit = s.lit(SHOPS);
  const look = lit ? "lamp" : s.dark > 0.5 ? "dark" : "day";
  const shade = lit ? 0 : s.dark > 0.5 ? 2 : 1;
  s.prop(ROOMS, `shop.back.${look}`, x - PAD, y - PAD);
  if (open) {
    const scene: Scene = { light: "lamp", acts: [], from: 8, to: 20 };
    perform(s, x, y + h + 13, ["florist", 34, ["work", 24], ["work", 27, "<"], ["stand", 34, "<"], ["front", 28]], scene, shade, 60);
  }
  s.prop(ROOMS, `shop.over.${look}`, x - PAD, y - PAD);
  if (hour > 21.5 || hour < 7.2) s.prop(ROOMS, "shutter", x, y);
  if (!open) return;
  s.prop(FRONT, "potfir", 216, 220);
  s.prop(FRONT, "bucket", 181, 235);
  s.prop(FRONT, "bucketw", 173, 236);
  s.prop(FRONT, "bucket", 164, 235, true);
}

function street(s: Stage): void {
  const { hour } = s.m;
  comings(s);
  shop(s);
  s.local(CARETAKER, (hour > 4.2 && hour < 4.8) || (hour > 16.9 && hour < 20.3));
  s.local(STEPS, hour > 8.6 || hour < 1);
  // The bicycle is the student's; it is out at noon.
  if (hour < 12.8 || hour > 16.4) {
    s.prop(FRONT, "bike", 408, 233);
    if (hour < 9 || s.weather.snow > 0.45) s.prop(FRONT, "bikesnow", 408, 232);
  }
  s.stroll(FRONT, { y: PAVEMENT, from: 30, to: 530, who: ["p1", "p2", "p3", "p4"], size: "m", every: 26, seed: 5, busy: s.crowd * 0.75 });
  const round = s.lampRound();
  const lamps = s.data.lamps as [number, number][];
  if (round !== null && round < 3.4) {
    // He comes from the left and stops under each lamp.
    const stops = [-60, ...lamps.map(([x]) => x - 9), 620];
    const n = Math.min(stops.length - 2, Math.max(0, Math.floor(round + 1)));
    const f = Math.min(1, Math.max(0, round + 1 - n));
    const walked = Math.min(1, f * 1.5);
    s.figure(STREET, "lamplighter", walked < 1 ? "walk" : "light", stops[n] + (stops[n + 1] - stops[n]) * walked, PAVEMENT + 3, { size: "m" });
  }
  lamps.forEach(([x, y], n) => {
    if (s.lit(FIRST_LAMP + n) && n === 1) s.halo(STREET, { x, y, r: 30, strength: 0.26, tint: [1, 0.82, 0.5] });
  });
  if (s.lit(200)) s.halo(FRONT, { x: 326, y: 217, r: 13, strength: 0.24, tint: [1, 0.8, 0.5] });
}

/** Birds by day, and at night the cat that belongs to nobody, on the snow of the low roof. */
function roof(s: Stage): void {
  const { hour } = s.m;
  if (hour > 7.3 && hour < 16.8) {
    for (let n = 0; n < 4; n++) {
      const { r, f } = s.beat(38 + n * 7, 30 + n);
      if (r < 0.3) continue;
      const x = (n < 2 ? 196 : 452) + n * 9;
      s.figure(FRONT, "pigeon", r > 0.6 && f > 0.4 && f < 0.6 ? "peck" : "stand", x, n < 2 ? 125 : 76, { size: "s", flip: r > 0.7, shift: n });
    }
  } else if (hour > 22 || hour < 5) {
    const { r, f } = s.beat(240, 31);
    if (r < 0.7) {
      const x = f < 0.12 ? 60 + f * 1240 : 208;
      s.figure(FRONT, "cat", f < 0.12 ? "walk" : r < 0.35 ? "sit" : "curl", Math.min(208, x), 126, { size: "s" });
    }
  }
}

export const place: PlaceModule = {
  planes: [{ depth: 0.42, picture: "far" }, { depth: 0.94 }, { depth: 1, picture: "front" }, { depth: 1.1, picture: "street" }, { depth: 1.3 }, { depth: 1.8, picture: "near" }],
  sky: { top: 58, horizon: 128, path: [70, 300, 70], clouds: 96 },
  live(s) {
    s.fireworks(0, { left: 60, right: 236, top: 74, ground: 128 });
    s.local(DAY, s.m.hour > DAYBREAK && s.m.hour < NIGHTFALL);
    FLASH.forEach((circuit, n) => s.local(circuit, isFireworks(s.m) && s.beat(0.9, 50 + n).r > 0.5));
    (Object.keys(MIDNIGHT) as Room[]).forEach((room, n) => drawRoom(s, room, n + 1));
    for (const [n, [x, y]] of (s.data.smoke as [number, number][]).entries()) s.smoke(FRONT, x, y, { size: 7, pace: 0.07, inks: ["mist", "haze"], strength: n % 2 ? 0.5 : 0.4 + 0.5 * s.crowd, seed: n * 5 + 1 });
    roof(s);
    street(s);
    s.snow(STREET, { left: 40, right: 520, top: 60, bottom: 256, share: 0.7 });
    s.snow(AIR, { left: 40, right: 520, top: 60, bottom: 262, share: 0.5, big: 0.4 });
    const [x, y] = s.data.cup as [number, number];
    s.smoke(NEAR, x, y, { size: 4, pace: 0.09, inks: ["white", "mist"], strength: 0.8 });
    s.specks(AIR, 7);
  },
};
