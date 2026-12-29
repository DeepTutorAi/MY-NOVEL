// The December town as numbers: what time it is there, who is where and what they do, which lamps are lit, the weather,
// the tram and the sky. Everything is a pure function of the time, so every reader sees the same town at the same moment,
// and any hour can be looked at without playing the hours before it.

/** Thailand keeps UTC+7 all year. */
const THAI_MS = 7 * 3600e3;
const DAY_MS = 864e5;

export type When = "morning" | "evening" | "night";

export interface Moment {
  /** Seconds, for motion; the same everywhere at the same moment. */
  t: number;
  /** Thai hour of the day, 0 up to 24, with its fraction. */
  hour: number;
  /** Thai calendar day, counted from 1970. */
  day: number;
  month: number;
  date: number;
  when: When;
}

export function momentAt(ms: number): Moment {
  const local = ms + THAI_MS;
  const day = Math.floor(local / DAY_MS);
  const hour = (local - day * DAY_MS) / 3600e3;
  const calendar = new Date(local);
  return {
    t: ms / 1000,
    hour,
    day,
    month: calendar.getUTCMonth() + 1,
    date: calendar.getUTCDate(),
    when: hour >= 6 && hour < 16 ? "morning" : hour >= 16 && hour < 19 ? "evening" : "night",
  };
}

/** A fixed random number from 0 to 1 for up to three keys. */
export function chance(a: number, b = 0, c = 0): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x165667b1, 0x9e3779b1) ^ Math.imul((c | 0) + 0x3c6ef372, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

const key = (name: string): number => {
  let h = 7;
  for (let i = 0; i < name.length; i++) h = (Math.imul(h, 31) + name.charCodeAt(i)) | 0;
  return h;
};

/** Smooth noise from 0 to 1 that takes a new value every `step` units of `x`. */
export function drift(x: number, step: number, seed: number): number {
  const at = Math.floor(x / step);
  const f = x / step - at;
  const u = f * f * (3 - 2 * f);
  return chance(at, seed) * (1 - u) + chance(at + 1, seed) * u;
}

const ramp = (x: number, from: number, to: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));

/** 0 in daylight, 1 once it is dark. */
export const darkness = (hour: number): number => (hour < 12 ? 1 - ramp(hour, 6, 7) : ramp(hour, 17, 18.6));

// ---- places and people

export const PLACES = ["bridge", "roofs", "quay", "square", "rink", "stop", "tram", "bakery", "room", "harbour", "hill", "clock", "house", "toys", "soup", "station"] as const;
export type PlaceKey = (typeof PLACES)[number];

export type Person = "grandpa" | "driver" | "baker" | "writer" | "girl" | "kid" | "sweeper" | "fisher" | "singers";

export interface Post {
  /** Null while this person is out of sight. */
  place: PlaceKey | null;
  act: string;
  /** Hours of the Thai day between which it lasts. */
  from: number;
  to: number;
}

type Entry = readonly [hour: number, place: PlaceKey | null, act: string];

const isEve = (m: Moment) => m.month === 12 && m.date === 24;
const isChristmas = (m: Moment) => m.month === 12 && m.date === 25;
const isYearsEnd = (m: Moment) => m.month === 12 && m.date === 31;
const isNewYear = (m: Moment) => m.month === 1 && m.date === 1;

export type NightKind = "sleep" | "fire" | "company";

/** How the old man spends the middle of the night that begins on `day`. Christmas and the turn of the year are never lonely. */
export function nightOf(day: number): NightKind {
  const eve = new Date(day * DAY_MS);
  const date = (eve.getUTCMonth() + 1) * 100 + eve.getUTCDate();
  if (date === 1224 || date === 1225 || date === 1231) return "company";
  const c = chance(day, 41);
  return c < 0.4 ? "company" : c < 0.72 ? "fire" : "sleep";
}

/** The old man's day; the dog is always with him. */
function grandpa(m: Moment): Entry[] {
  const late = (n: number) => (chance(m.day, 11, n) - 0.5) * 0.4;
  const before = nightOf(m.day - 1);
  const tonight = nightOf(m.day);
  const noon: PlaceKey[] = chance(m.day, 12) < 0.5 ? ["square", "rink", "stop"] : ["rink", "square", "stop"];
  const day: Entry[] = [
    [0, "bridge", before],
    [before === "company" ? 1.9 : 1.3, "bridge", "sleep"],
    [6.1 + late(0), "bridge", "wake"],
    [6.9 + late(0), "quay", "push"],
    [7.3 + late(1), "bakery", "bread"],
    [8.4 + late(2), noon[0], "work"],
    [11.4 + late(3), noon[1], "rest"],
    [13.6 + late(4), noon[2], "guitar"],
    [16.6 + late(5), "quay", "push"],
    [17.2 + late(6) / 2, "bridge", "light"],
    [18, "bridge", chance(m.day, 13) < 0.6 ? "guitar" : "fire"],
    [20.6 + late(7), "bridge", "sleep"],
  ];
  if (chance(m.day, 14) < 0.4) day.splice(-1, 1, [19.2, "soup", "eat"], [20.3, "bridge", "fire"], [21, "bridge", "sleep"]);
  if (tonight !== "sleep") day.push([23.4 + late(8) / 2, "bridge", "fire"]);
  const evening = (hour: number) => day.filter(([from]) => from < hour);
  if (isEve(m)) return [...evening(20), [20.6, "square", "rest"], [22.6, "bridge", "company"]];
  if (isYearsEnd(m)) return [...evening(21.5), [22.4, "quay", "wait"]];
  if (isNewYear(m)) return [[0, "quay", "wait"], [0.35, "bridge", "company"], [2.4, "bridge", "sleep"], ...day.slice(2)];
  return day;
}

function driver(m: Moment): Entry[] {
  const visits = nightOf(m.day - 1) === "company";
  const day: Entry[] = [
    // On Christmas Eve he has been there since half past ten and stays over midnight.
    isChristmas(m) ? [0, "bridge", "company"] : [0, null, "work"],
    [0.3, visits ? "bridge" : "soup", visits ? "company" : "eat"],
    [visits ? 1.8 : 1.1, null, "sleep"],
    [9.2, null, "home"],
    [10.6, chance(m.day, 21) < 0.5 ? "bakery" : "square", "walk"],
    [11.2, null, "home"],
    [15.2, "stop", "talk"],
    [15.6, "tram", "work"],
  ];
  if (isEve(m)) day.push([22.6, "bridge", "company"]);
  if (isYearsEnd(m)) day.push([22.6, "quay", "wait"]);
  if (isNewYear(m)) day.splice(0, 2, [0, "quay", "wait"], [0.35, "bridge", "company"]);
  return day;
}

/** The nights when everybody stays up: the visit to the old man, the bank at midnight. */
function feast(m: Moment, plan: Entry[]): Entry[] {
  if (isYearsEnd(m)) return [...plan.filter(([from]) => from < 22), [22.8, "quay", "wait"]];
  if (isNewYear(m)) return [[0, "quay", "wait"], [0.35, null, "sleep"], ...plan.filter(([from]) => from > 5.5)];
  return plan;
}

const PLANS: Record<Person, (m: Moment) => Entry[]> = {
  grandpa,
  driver,
  baker: (m) => {
    const work: Entry[] = [[5.4, "bakery", "bake"], [7.2, "bakery", "sell"], [11.2, "square", "walk"], [12, null, "home"]];
    if (isChristmas(m) || isNewYear(m)) return [[0, "bridge", "company"], [1.6, null, "sleep"], ...work, [20.2, null, "sleep"]];
    const day: Entry[] = [[0, null, "sleep"], [2.8, "bakery", "knead"], ...work];
    // Somebody comes home by train on Christmas Eve.
    if (isEve(m)) return [...day, [18.8, "station", "meet"], [19.8, "square", "walk"], [22.6, "bridge", "company"]];
    if (isYearsEnd(m)) return feast(m, day);
    return [...day, [18.6, chance(m.day, 31) < 0.6 ? "square" : "rink", "walk"], [20.2, null, "sleep"]];
  },
  writer: (m) => {
    const tired = chance(m.day, 32) < 0.45;
    return [
      [0, "room", "write"],
      [tired ? 1.4 : 2.9, "room", tired ? "nap" : "write"],
      [3.4, "room", "sleep"],
      [9.4, "room", "noodles"],
      [10, "bakery", "walk"],
      [10.7, "tram", "ride"],
      [11.4, "square", "walk"],
      [12.4, "room", "think"],
      [14, "room", "write"],
      [17.1, "room", "window"],
      [17.7, "stop", "walk"],
      [18.6, "room", "write"],
      [20.9, "room", "window"],
      [21.3, "room", "write"],
      [23, chance(m.day, 34) < 0.5 ? "soup" : "room", "noodles"],
      [23.5, "room", "write"],
    ];
  },
  girl: (m) => feast(m, [
    [0, null, "work"],
    [5.7, "tram", "doze"],
    [6.1, "stop", "arrive"],
    [6.4, null, "sleep"],
    [15.6, null, "home"],
    [16.2, chance(m.day, 33) < 0.5 ? "square" : "rink", "walk"],
    [17.4, null, "home"],
    [18.2, "stop", "wait"],
    [18.9, "tram", "ride"],
    [19.3, null, "work"],
  ]),
  kid: (m) => {
    const sled = m.day % 2 === 0;
    return feast(m, [
      [0, null, "sleep"],
      [7.6, null, "home"],
      [8.8, sled ? "hill" : "rink", sled ? "sled" : "snowman"],
      [11.6, null, "home"],
      [14.2, sled ? "rink" : "hill", sled ? "snowman" : "sled"],
      [17.2, "toys", "look"],
      [17.8, "square", "walk"],
      [18.6, null, "home"],
      [20.6, null, "sleep"],
    ]);
  },
  sweeper: () => [
    [0, null, "sleep"],
    [4.8, "square", "sweep"],
    [7, "stop", "sweep"],
    [8.2, "quay", "sweep"],
    [9.4, null, "home"],
  ],
  fisher: () => [
    [0, null, "sleep"],
    [4.2, "harbour", "leave"],
    [4.7, null, "fish"],
    [9.2, "quay", "mend"],
    [11.6, null, "home"],
    [15.9, "quay", "row"],
    [16.5, "harbour", "return"],
    [17.2, null, "home"],
  ],
  singers: (m) => {
    const big = isEve(m) || isChristmas(m);
    const where: PlaceKey = big ? "square" : (["stop", "hill", "square", "quay", "bakery"] as const)[m.day % 5];
    return [
      [0, null, "home"],
      [big ? 18.4 : 19, where, "sing"],
      [big ? 21.2 : 19.9, null, "home"],
    ];
  },
};

/** Where a person is now and what they are doing. */
export function whereIs(who: Person, m: Moment): Post {
  const plan = PLANS[who](m);
  let at = 0;
  while (at + 1 < plan.length && plan[at + 1][0] <= m.hour) at++;
  return { place: plan[at][1], act: plan[at][2], from: plan[at][0], to: plan[at + 1]?.[0] ?? 24 };
}

export const PEOPLE = Object.keys(PLANS) as Person[];

/** How busy the open air is, 0 to 1: nobody at four in the morning, most after dark on a market evening. */
export function crowd(m: Moment): number {
  const h = m.hour;
  const day = 0.42 * ramp(h, 6, 9) * (1 - ramp(h, 21.5, 23.6));
  const evening = 0.55 * ramp(h, 16, 18.5) * (1 - ramp(h, 20.5, 22.8));
  const feast = isEve(m) || isChristmas(m) ? 1.25 : isYearsEnd(m) ? 1.3 : 1;
  const midnight = (isYearsEnd(m) ? ramp(h, 21, 23.4) : isNewYear(m) ? 1 - ramp(h, 0.4, 1.6) : 0) * 0.9;
  return Math.min(1, Math.max((day + evening) * feast, midnight));
}

/** How far the snowman of this day has got: 0 nothing, 1 one ball, 2 two, 3 finished. It stands through the night. */
export function snowman(m: Moment): number {
  const work = whereIs("kid", { ...m, hour: m.day % 2 === 0 ? 15 : 10 });
  if (m.hour < 6.5) return 3;
  return m.hour < work.from ? 0 : Math.min(3, Math.floor(ramp(m.hour, work.from, work.to - 0.3) * 3.999));
}

/** The girl forgets her scarf on some nights; it waits on the bench until she is back in the morning. */
export function scarfLeft(m: Moment): boolean {
  const night = m.hour < 12 ? m.day - 1 : m.day;
  return chance(night, 51) < 0.6 && (m.hour >= 18.9 || m.hour < 6.15);
}

// ---- lamps

/** Lamp circuits: every lit pixel of a picture belongs to one. 1 to 180 are homes, 181 to 199 people who stay up. */
export const CIRCUIT = {
  always: 0,
  owls: 181,
  street: 200,
  fairy: 201,
  shops: 202,
  bakery: 203,
  church: 204,
  tree: 205,
  beacon: 206,
  room: 207,
  cabin: 208,
  manor: 209,
  tram: 210,
  /** Nine that a place switches itself. */
  local: 211,
  /** Ten street lamps in the order the lamplighter reaches them. */
  lamps: 220,
  /** Eight groups of slowly twinkling bulbs. */
  twinkle: 240,
  /** Four groups of coloured bulbs, one dark at a time. */
  blink: 250,
  flame: 254,
} as const;

/** The hour the lamplighter begins in each place, and the hour he puts the lamps out. */
export const LAMP_ROUND = 17.15;
export const LAMP_PACE = 0.02;
const LAMPS_OUT = 6.45;
const lampStart = (place: PlaceKey) => LAMP_ROUND + PLACES.indexOf(place) * 0.035;

/** How many lamps of this place the lamplighter has lit, with fractions while he walks; null when he is not here. */
export function lampWalk(place: PlaceKey, m: Moment): number | null {
  const n = (m.hour - lampStart(place)) / LAMP_PACE;
  return n > -1.5 && n < 11.5 ? n : null;
}

function homeLit(id: number, m: Moment): boolean {
  const c = (n: number) => chance(id, m.day, n);
  if (chance(id, 3) < 0.1) return false;
  if (chance(id, 4) < 0.04) return m.hour > 17.5 || m.hour < 6.5;
  const h = m.hour;
  // Hardly anybody goes to bed before the new year has begun.
  const bed = isYearsEnd(m) ? 24 : 21.2 + 3.3 * c(4);
  const yesterdayBed = isNewYear(m) ? 0.6 + 2 * c(4) : 21.2 + 3.3 * chance(id, m.day - 1, 4) - 24;
  const lit = h < yesterdayBed || (h > 5.4 + 1.9 * c(1) && h < 7 + 0.9 * c(2)) || (h > 16.7 + 2.6 * c(3) && h < bed);
  // Somebody leaves the room for a while.
  return lit && chance(id, Math.floor(m.t / 900 + chance(id, 5) * 9), 6) > 0.16;
}

/** Whether a circuit is on. Local circuits are the place's own business. */
export function circuitOn(id: number, m: Moment, place: PlaceKey): boolean {
  const h = m.hour;
  const feast = isEve(m) || isChristmas(m) || isYearsEnd(m) || isNewYear(m);
  const fairy = h > 16.9 || h < (feast ? 3 : 1.6);
  if (id === CIRCUIT.always) return true;
  if (id < CIRCUIT.owls) return homeLit(id, m);
  if (id < CIRCUIT.street) return h > 18 + chance(id, m.day) || h < 2.4 + 2.4 * chance(id, m.day - 1, 1);
  if (id === CIRCUIT.street) return h > lampStart(place) + 0.05 || h < LAMPS_OUT;
  if (id === CIRCUIT.fairy) return fairy;
  if (id === CIRCUIT.shops) return (h > 7.3 && h < 8.8) || (h > 15.4 && h < (feast ? 23.5 : 21.4));
  if (id === CIRCUIT.bakery) return whereIs("baker", m).place === "bakery";
  if (id === CIRCUIT.church) return h > 16.8 || h < (feast ? 2 : 0.2);
  // The tree on the square burns until morning, wherever it is seen from.
  if (id === CIRCUIT.tree) return h > 16.6 || h < 7;
  if (id === CIRCUIT.beacon) return h > 16.7 || h < 6.7;
  if (id === CIRCUIT.room) {
    const writer = whereIs("writer", m);
    return writer.place === "room" && writer.act !== "sleep" && (h > 16.4 || h < 8);
  }
  if (id === CIRCUIT.cabin) return h > 16.5 || h < 1.2 || (h > 5.8 && h < 7.4);
  if (id === CIRCUIT.manor) return h > 20.2 || h < 4.4;
  if (id === CIRCUIT.tram) return h > 16.2 || h < 7.2;
  if (id >= CIRCUIT.lamps && id < CIRCUIT.lamps + 10) return h > lampStart(place) + (id - CIRCUIT.lamps) * LAMP_PACE || h < LAMPS_OUT - (id - CIRCUIT.lamps) * 0.01;
  if (id >= CIRCUIT.twinkle && id < CIRCUIT.twinkle + 8) return fairy && (Math.floor(m.t * 0.7 + id * 0.37) + id * 3) % 7 !== 0;
  if (id >= CIRCUIT.blink && id < CIRCUIT.blink + 4) return fairy && (Math.floor(m.t * 0.55) + id) % 4 !== 0;
  if (id === CIRCUIT.flame) return chance(Math.floor(m.t * 8), 9) > 0.18;
  return false;
}

// ---- weather, sky, tram

export interface Weather {
  /** Falling snow, 0 to 1. */
  snow: number;
}

export function weatherAt(m: Moment): Weather {
  const hours = m.t / 3600;
  const wet = drift(hours, 2.7, 61) * 0.75 + drift(hours, 0.8, 62) * 0.25;
  let snow = ramp(wet, 0.36, 0.74);
  if (isEve(m) || (isChristmas(m) && m.hour < 12)) snow = Math.max(snow, 0.45);
  // The sky clears for the fireworks.
  if (isYearsEnd(m)) snow = Math.min(snow, 1 - 0.85 * ramp(m.hour, 23.3, 23.9));
  if (isNewYear(m)) snow = Math.min(snow, 0.15 + 0.85 * ramp(m.hour, 0.4, 1));
  return { snow };
}

/** How far the wind has carried a flake sideways since time began, in art pixels; it breathes but never turns back. */
export const windPath = (t: number): number => 2.4 * t + 26 * Math.sin(t * 0.05) + 9 * Math.sin(t * 0.13);

/** Seconds a rocket climbs before it opens. */
export const CLIMB_S = 1.3;
/** Rockets go up in the first minutes of the new year; the first of them open on the stroke of midnight. */
export const isFireworks = (m: Moment): boolean => (isNewYear(m) && m.hour < 0.3) || (isYearsEnd(m) && m.hour >= 24 - CLIMB_S / 3600);
/** The rockets in the air: a number for each and its age in seconds. */
export function rocketsAt(m: Moment): { n: number; age: number }[] {
  const every = 0.62;
  const last = Math.floor(m.t / every);
  const list: { n: number; age: number }[] = [];
  if (!isFireworks(m) && !isFireworks(momentAt((m.t - 5) * 1000))) return list;
  for (let n = last - 7; n <= last; n++) {
    const age = m.t - (n + chance(n, 81) * 0.7) * every;
    if (age >= 0 && isFireworks(momentAt((m.t - age) * 1000))) list.push({ n, age });
  }
  return list;
}

const SYNODIC_DAYS = 29.530588853;
/** New moon of 6 January 2000, 18:14 UTC, in days from 1970. */
const NEW_MOON = 10962.7597;

export interface SkyBody {
  /** 0 at the eastern end of its path, 1 at the western. */
  across: number;
  /** 0 on the horizon, 1 at its highest. */
  up: number;
}

export interface Moon extends SkyBody {
  /** 0 new, 0.5 full, 1 new again. */
  phase: number;
}

/** The real moon of the date; it is at its highest at midnight when full, and earlier or later otherwise. */
export function moonAt(m: Moment): Moon | null {
  const phase = ((((m.t / 86400 - NEW_MOON) / SYNODIC_DAYS) % 1) + 1) % 1;
  const highest = 12 + phase * 24;
  const from = (((m.hour - highest + 36) % 24) + 24) % 24 - 12;
  const across = (from + 6.2) / 12.4;
  if (across < 0 || across > 1) return null;
  return { phase, across, up: Math.sin(Math.PI * across) };
}

/** The low winter sun. */
export function sunAt(m: Moment): SkyBody | null {
  const across = (m.hour - 6.5) / 11.4;
  return across < 0 || across > 1 ? null : { across, up: Math.sin(Math.PI * across) };
}

export interface Tram {
  /** Seconds since this run began, up to TRAM_EVERY_S. */
  s: number;
  /** 1 to the right, -1 to the left. */
  way: 1 | -1;
}

/** A tram sets out this often, by turns in each direction. */
export const TRAM_EVERY_S = 110;

/** The tram on a run that set out between 05:09 and 00:12, or null; a run that has begun is always finished. */
export function tramAt(m: Moment): Tram | null {
  const run = Math.floor(m.t / TRAM_EVERY_S);
  const s = m.t - run * TRAM_EVERY_S;
  const began = (m.hour - s / 3600 + 24) % 24;
  if (began >= 0.2 && began < 5.15) return null;
  return { s, way: run % 2 === 0 ? 1 : -1 };
}

// ---- which place is on the screen

/** One place stays on the screen this long, the change into the next one included. */
export const STAY_S = 105;
/** Places between two visits to the same one, at least. */
const APART = 4;
const TOUR = 24;

/** How much there is to see in a place now: people first, then what belongs to the hour. */
export function interest(place: PlaceKey, m: Moment): number {
  let worth = 1;
  for (const who of PEOPLE) if (whereIs(who, m).place === place) worth += who === "grandpa" ? 1.6 : 0.8;
  if (place === "bridge" && (nightOf(m.hour < 12 ? m.day - 1 : m.day) === "company" && (m.hour < 1.8 || m.hour > 22.6))) worth += 1.2;
  if (place === "bakery" && m.hour > 3 && m.hour < 8) worth += 1;
  if (place === "rink" && m.hour > 16 && m.hour < 21) worth += 0.8;
  if (place === "square" && m.hour > 17 && m.hour < 22) worth += 0.8;
  if ((place === "tram" || place === "stop") && !tramAt(m)) worth -= 0.4;
  if (place === "house" && ((m.hour > 6 && m.hour < 8.5) || (m.hour > 17 && m.hour < 23))) worth += 1.2;
  if (place === "soup" && (m.hour > 18.5 || m.hour < 1.5)) worth += 0.8;
  if (place === "station" && isEve(m) && m.hour > 18 && m.hour < 20) worth += 2;
  if (isFireworks(m) && WIDE_SKY.includes(place)) worth += 4;
  // The bell strikes the hours of the evening.
  const next = Math.ceil(m.hour);
  if (place === "clock" && next >= 19 && next <= 23 && (next - m.hour) * 3600 < STAY_S - 20) worth += 3;
  return worth;
}

const WIDE_SKY: readonly PlaceKey[] = ["quay", "roofs", "hill", "harbour", "house", "soup"];

/** What the tour must not miss, as [month, date, from hour, to hour, place]: a homecoming, and the turn of the year. */
const APPOINTMENTS: readonly (readonly [number, number, number, number, PlaceKey])[] = [
  [12, 24, 18.98, 19.05, "station"],
  [12, 31, 23.95, 24, "quay"],
  [1, 1, 0, 0.03, "quay"],
];

function appointment(m: Moment): PlaceKey | null {
  const until = m.hour + STAY_S / 3600;
  return APPOINTMENTS.find(([month, date, from, to]) => m.month === month && m.date === date && m.hour < to && until > from)?.[4] ?? null;
}

/** The place on the screen in one slot of the tour, the same for every reader. */
export function tourAt(slot: number, open: readonly PlaceKey[] = PLACES): PlaceKey {
  const first = Math.floor(slot / TOUR) * TOUR;
  const seen: PlaceKey[] = [];
  const apart = Math.min(APART, open.length - 1);
  for (let n = first - apart; n <= slot; n++) {
    const m = momentAt(n * STAY_S * 1000);
    const due = appointment(m);
    if (due && open.includes(due)) {
      seen.push(due);
      continue;
    }
    const recent = apart > 0 ? seen.slice(-apart) : [];
    const free = open.filter((place) => !recent.includes(place));
    const worth = free.map((place) => interest(place, m) ** 1.5);
    let pick = chance(n, 71) * worth.reduce((a, b) => a + b, 0);
    let at = 0;
    while (at < free.length - 1 && (pick -= worth[at]) > 0) at++;
    seen.push(free[at]);
  }
  return seen[seen.length - 1];
}

export const slotAt = (t: number): number => Math.floor(t / STAY_S);

export { key as nameKey };
