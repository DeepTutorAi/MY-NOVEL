// The railway station at the edge of the town, seen along the platform. A few trains an hour by day, hardly one at night; in
// between it is quiet. Once a year, on Christmas Eve at seven, somebody whom the baker has waited for gets off.

import { chance, type Post } from "../town-core";
import type { FigureOptions, PlaceModule, Stage } from "../types";

const VALLEY = 1;
const HALL = 2;
const TRACK = 3;
const POSTS = 4;
const PLATFORM = 5;
const ROOM = 6;

// The perspective of the picture (see places/station.py): metres to the right of the eye, above the platform, ahead of the eye.
const FOCAL = 320;
const EYE = { x: 345, y: 160, up: 3.2 };
const across = (x: number, z: number): number => EYE.x + (x * FOCAL) / z;
const down = (y: number, z: number): number => EYE.y + ((EYE.up - y) * FOCAL) / z;

const CLOCK = { x: 345, y: 131 };
const SIGNAL = { x: 321, y: 145 };
/** The engine stands with its buffers this far from the eye. */
const HALT_Z = 14.55;
const ENGINE_X = -9.5;
/** Rows people walk on: before the coach doors (small figures), and near us (the larger ones). */
const FAR_ROW = 199;
const NEAR_ROW = 220;
/** The guard keeps a step in front of everybody else, so that he passes them and does not walk through them. */
const GUARD_ROW = 223;
const DOORS = [{ x: 249, y: 199 }, { x: 271, y: 192 }] as const;
/** Behind this column the waiting room hides whoever walks on the near row, or on the far one. */
const NEAR_EXIT = 388;
const FAR_EXIT = 366;
const BENCH = { x: 254, y: 221 };

const COME_S = 54;
const STAND_S = 92;
const LEAVE_S = 60;
const BRAKE = 0.36;
const PULL = 0.3;

const PASSENGERS = ["p1", "blue", "p3", "p4"] as const;

type Trio = [x: number, y: number, z: number];
interface Art {
  steps: Trio[];
  lamps: [left: number, right: number, y: number, scale: number][];
  /** People of this place only: name, size, pose, and for each frame its foot and its width. */
  own: Record<string, Partial<Record<"s" | "m", Record<string, [ax: number, ay: number, w: number][]>>>>;
}

const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const ease = (x: number): number => clamp(x) ** 2 * (3 - 2 * clamp(x));

// ---- the timetable

/** Hours at which a train comes to a stand: every quarter from six to ten in the evening, a few times in the night. */
const NIGHT_TRAINS = [0 + 20 / 60, 2 + 10 / 60, 4 + 40 / 60, 5 + 25 / 60];
const TIMETABLE: readonly number[] = [...NIGHT_TRAINS, ...Array.from({ length: 65 }, (_, n) => 6 + n / 4), 22 + 40 / 60, 23 + 35 / 60];

interface Run {
  /** Seconds since the train came to a stand; negative while it is still coming. */
  q: number;
  /** Its number in the timetable of the day. */
  n: number;
  /** The one in the small hours, that nobody uses. */
  empty: boolean;
}

/** The train that is nearest in time. */
function runAt(hour: number): Run {
  let n = 0;
  while (n + 1 < TIMETABLE.length && hour > (TIMETABLE[n] + TIMETABLE[n + 1]) / 2 + 0.01) n++;
  return { q: (hour - TIMETABLE[n]) * 3600, n, empty: n === 1 };
}

/** How far ahead of the eye its buffers are, or null while there is no train. */
function trainZ(q: number): number | null {
  if (q < -COME_S || q > STAND_S + LEAVE_S) return null;
  if (q < 0) return HALT_Z + (BRAKE / 2) * q * q;
  return q < STAND_S ? HALT_Z : HALT_Z + (PULL / 2) * (q - STAND_S) ** 2;
}

// ---- steam

const PUFFS = [2, 3, 4, 6, 8, 11, 14, 18, 23] as const;

/** One cloud of about radius `r` around a point; `thin` when it dissolves. */
function puff(s: Stage, plane: number, x: number, y: number, r: number, thin: boolean, flip: boolean): void {
  let size: number = PUFFS[0];
  for (const one of PUFFS) if (r >= one * 0.92) size = one;
  s.prop(plane, `${thin ? "mist" : "puff"}${size}`, Math.round(x - size - 2), Math.round(y - size), flip);
}

/** What the chimney leaves over the track while the engine works: each cloud stays where it was made, grows, and dissolves. */
function plume(s: Stage, q: number, from: number, to: number): void {
  const every = 0.7;
  const life = 6;
  for (let n = Math.ceil((q - life) / every); n * every <= q; n++) {
    const born = n * every;
    const z = born >= from && born <= to ? trainZ(born) : null;
    if (z === null) continue;
    const age = (q - born) / life;
    const scale = FOCAL / z;
    // Close to us it only breathes: the clouds stay low and small.
    const near = clamp((scale - 5) / 9);
    const r = (0.6 + 2.6 * age) * scale * (1 - 0.72 * near);
    puff(s, TRACK, across(ENGINE_X + 1.6 * age, z + 1.6 + 2 * age), down(4.5 + (3.4 - 2.6 * near) * age, z + 1.6), r, age > 0.66, n % 2 === 0);
  }
}

/** Steam let out beside the wheels, rolling over the platform: big, soft and slow. */
function hiss(s: Stage, q: number, from: number, to: number, size = 1): void {
  const every = 1.7;
  const life = 8;
  for (let n = Math.ceil((q - life) / every); n * every <= q; n++) {
    const born = n * every;
    if (born < from || born > to) continue;
    const age = (q - born) / life;
    const [a, b] = [chance(n, 7, 1), chance(n, 7, 2)];
    const reach = (1 - (1 - age) ** 2) * (64 + 34 * a);
    puff(s, PLATFORM, 190 + reach, 228 - age * (12 + 22 * b), (5 + 19 * Math.sqrt(age)) * size * (0.8 + 0.3 * b), age > 0.68, n % 2 === 0);
  }
}

// ---- the train

function train(s: Stage, art: Art, run: Run): void {
  const { q } = run;
  const z = trainZ(q);
  if (z === null) return;
  const scale = FOCAL / z;
  let step = 0;
  while (step + 1 < art.steps.length && Math.abs(art.steps[step + 1][0] - scale) <= Math.abs(art.steps[step][0] - scale)) step++;
  const leaving = q > STAND_S - 12;
  if (scale > 0.8) {
    const [, x, y] = art.steps[step];
    s.prop(TRACK, `train${step}`, x, y);
  }
  // Lamps: cream while it comes, red once it is about to go back the way it came.
  const seen = art.steps[step][0];
  const lampZ = FOCAL / seen;
  if (leaving) {
    const d = Math.max(1, Math.round(0.28 * seen));
    for (const x of [-10.55, -8.45]) s.box(TRACK, Math.round(across(x, lampZ) - d / 2), Math.round(down(1.1, lampZ) - d / 2), d, d, "red");
    s.halo(TRACK, { x: across(-8.45, lampZ), y: down(1.1, lampZ), r: 6 + seen * 0.5, strength: 0.5, tint: [1, 0.25, 0.25] });
  } else if (q < 6) {
    const [x, y] = [across(ENGINE_X, z), down(3.02, z)];
    if (scale < 2) s.box(TRACK, Math.round(x), Math.round(y), 1 + Math.round(scale / 2), 1 + Math.round(scale / 2), "cream");
    s.halo(HALL, { x, y, r: 7 + scale * 1.6, strength: 0.7 * clamp((q + COME_S) / 5) * clamp((6 - q) / 6), tint: [1, 0.88, 0.6] });
  }
  // Both doors of the first coach stand open while people come and go.
  if (!run.empty && q > 3 && q < STAND_S - 8) {
    s.box(TRACK, 246, 166, 5, 30, "cream");
    s.box(TRACK, 245, 165, 1, 32, "ink");
    s.box(TRACK, 271, 165, 3, 25, "cream");
  }
  plume(s, q, -COME_S, -5);
  plume(s, q, STAND_S + 1, STAND_S + LEAVE_S);
  // At rest the chimney only smokes a little, away from us.
  if (q > -3 && q < STAND_S + 3) for (let k = 0; k < 6; k++) {
    const age = (s.t * 0.11 + k / 6) % 1;
    puff(s, TRACK, across(ENGINE_X, HALT_Z + 1.6) - 30 * age ** 1.3, 143 - 19 * age, 2 + 6 * age, age > 0.62, k % 2 === 0);
  }
}

function signal(s: Stage, q: number): void {
  const free = (q > -COME_S - 40 && q < -2) || (q > STAND_S - 16 && q < STAND_S + 30);
  s.prop(HALL, free ? "arm1" : "arm0", SIGNAL.x - 6, SIGNAL.y - 1);
  s.box(HALL, SIGNAL.x + 1, SIGNAL.y, 2, 2, free ? "aqua" : "red");
  s.halo(HALL, { x: SIGNAL.x + 2, y: SIGNAL.y + 1, r: 7, strength: 0.25 + 0.3 * s.dark, tint: free ? [0.35, 1, 0.75] : [1, 0.3, 0.3] });
}

// ---- people

const RATE: Record<string, number> = { walk: 7, stand: 1.1, sit: 0.9, shop: 0.7, wave: 3.2 };

/** A figure of the shared kit, or one of our own; those are drawn from the sheet of this place. */
function figure(s: Stage, plane: number, who: string, pose: string, x: number, y: number, options: FigureOptions = {}): void {
  const { size = "s", flip = false, shift = 0 } = options;
  const mine = (s.data as unknown as Art).own[who]?.[size];
  if (!mine) return s.figure(plane, who, pose, x, y, options);
  const seen = mine[pose] ? pose : "stand";
  const list = mine[seen];
  if (!list) return;
  const n = Math.floor((s.t + shift) * (options.fps ?? RATE[seen] ?? 1)) % list.length;
  const [ax, ay, w] = list[n];
  s.prop(plane, `${who}-${size}-${seen}${n}`, Math.round(x) - (flip ? w - 1 - ax : ax), Math.round(y) - ay, flip);
}

/** Somebody on a straight way between two columns; nothing before the start and after the end. */
function walk(s: Stage, who: string, at: number, from: number, to: number, y: number, options: FigureOptions & { pace?: number; plane?: number } = {}): boolean {
  const pace = options.pace ?? (options.size === "m" ? 15 : 9);
  const gone = at * pace;
  if (gone < 0 || gone > Math.abs(to - from)) return false;
  figure(s, options.plane ?? PLATFORM, who, "walk", from + Math.sign(to - from) * gone, y, { fps: options.size === "m" ? pace * 0.42 : pace * 0.6, ...options, flip: to < from });
  return true;
}

/** Travellers of one train: some get off and leave by the waiting room, some have waited and get in. */
function travellers(s: Stage, run: Run, shy: boolean): void {
  if (run.empty) return;
  const { q, n } = run;
  const key = s.m.day * 100 + n;
  const many = 1 + Math.round(2.6 * s.crowd + chance(key, 1));
  const cast = (k: number) => PASSENGERS[Math.floor(chance(key, k, 2) * 4)];
  for (let k = 0; k < many; k++) {
    const door = DOORS[k % 2];
    const out = 7 + k * 6.5 + 3 * chance(key, k, 3);
    const who = cast(k);
    // A moment at the door, then off.
    if (q > out && q < out + 1.6) figure(s, PLATFORM, who, "stand", door.x + 4, door.y, { shift: k });
    walk(s, who, q - out - 1.6, door.x + 4, FAR_EXIT, door.y, { shift: k });
  }
  const board = shy ? 0 : Math.min(3, many);
  for (let k = 0; k < board; k++) {
    const door = DOORS[(k + 1) % 2];
    const who = cast(k + 10);
    const spot = 318 - k * 17 - 5 * chance(key, k, 4);
    const arrive = -150 + k * 34 + 14 * chance(key, k, 5);
    const go = 24 + k * 6 + 4 * chance(key, k, 6);
    const y = FAR_ROW - (k % 2) * 3;
    if (walk(s, who, q - arrive, FAR_EXIT, spot, y, { shift: k })) continue;
    if (q > arrive && q < go) figure(s, PLATFORM, who, "stand", spot, y, { flip: true, shift: k * 1.7 });
    else if (q >= go) walk(s, who, q - go, spot, door.x + 2, y, { shift: k });
  }
}

/** Somebody who has time: sits on the bench for a while, gets up for a look when a train is in. */
function waiter(s: Stage, q: number): void {
  const long = 780;
  const { n, f, r } = s.beat(long, 4);
  const night = s.m.hour < 5.3 || s.m.hour > 23.2;
  if (r > (night ? 0.22 : 0.4 + 0.5 * s.crowd)) return;
  const who = PASSENGERS[Math.floor(chance(n, 4, 9) * 4)];
  const at = f * long;
  const way = (NEAR_EXIT - BENCH.x) / 15;
  if (walk(s, who, at, NEAR_EXIT, BENCH.x, NEAR_ROW, { size: "m" })) return;
  if (at > long - way) return void walk(s, who, at - long + way, BENCH.x, NEAR_EXIT, NEAR_ROW, { size: "m" });
  if (q > -9 && q < STAND_S - 20) figure(s, PLATFORM, who, "stand", BENCH.x + 12, NEAR_ROW, { size: "m", flip: true });
  else figure(s, PLATFORM, who, "sit", BENCH.x, BENCH.y - 1, { size: "m" });
}

/** The guard in his red cap: out for every train, and at night a round with the lantern. */
function guard(s: Stage, run: Run): void {
  const { q } = run;
  const post = s.here("baker") ? 214 : 300;
  const one = (pose: string, x: number, flip: boolean, lantern: boolean) => {
    figure(s, PLATFORM, "guard", pose, x, GUARD_ROW, { size: "m", flip, fps: pose === "walk" ? 5 : undefined });
    if (!lantern) return;
    const hand = Math.round(x) + (flip ? -7 : 6) + Math.round(Math.sin(s.t * 3));
    s.box(PLATFORM, hand, GUARD_ROW - 13, 3, 1, "ink");
    s.box(PLATFORM, hand, GUARD_ROW - 12, 3, 4, "amber");
    s.box(PLATFORM, hand + 1, GUARD_ROW - 11, 1, 2, "cream");
    s.halo(POSTS, { x: hand + 1, y: GUARD_ROW - 10, r: 15, strength: 0.32, tint: [1, 0.75, 0.4] });
  };
  const dark = s.dark > 0.6;
  const [out, back] = [-46, STAND_S + 12];
  const pace = 13;
  const way = NEAR_EXIT - post;
  const gone = (q - out) * pace;
  if (q > out && q < back + way / pace) {
    if (gone < way) return one("walk", NEAR_EXIT - gone, true, dark);
    if (q > back) return one("walk", post + (q - back) * pace, false, dark);
    // He lifts his hand, and the train may go.
    if (q > STAND_S - 7 && q < STAND_S + 1) return one("wave", post, true, false);
    return one("stand", post, true, dark);
  }
  if (s.m.hour > 5.4 && s.m.hour < 22) return;
  // The round: to the edge of the platform, a look along the track, and back.
  const long = 170;
  const { f, r } = s.beat(long, 12);
  const at = f * long;
  const turn = 200;
  const span = NEAR_EXIT - turn;
  const [there, look] = [span / 11, 16];
  if (r > 0.72 || Math.abs(q) < 60 || at > there * 2 + look) return;
  if (at < there) one("walk", NEAR_EXIT - at * 11, true, true);
  else if (at < there + look) one("stand", turn, true, true);
  else one("walk", turn + (at - there - look) * 11, false, true);
}

/** Christmas Eve at seven. Seconds are counted from the moment the train stands. */
function reunion(s: Stage, post: Post): void {
  const train = 19;
  const q = (s.m.hour - train) * 3600;
  const came = (s.m.hour - post.from) * 3600;
  const wait = 304;
  const [meet, held, left] = [40, 78, (post.to - train) * 3600 - 40];
  const [him, her] = [290, 301];
  const m = { size: "m" } as const;
  // She is there early, looks along the track, turns round to the clock, looks again.
  if (q < 34) {
    if (walk(s, "baker", came, NEAR_EXIT, wait, NEAR_ROW, m)) return;
    const { f, r } = s.beat(9, 31);
    s.figure(PLATFORM, "baker", "stand", wait, NEAR_ROW, { ...m, flip: q > -30 || !(r < 0.4 && f > 0.4) });
  }
  // The last one to get off stops beside the coach and looks; steam rolls between them.
  if (q > 17 && q < 29) figure(s, PLATFORM, "home", "stand", DOORS[0].x + 5, FAR_ROW, {});
  // Out of the steam, and nobody else is left on the platform.
  if (q >= 29 && q < meet) figure(s, PLATFORM, "home", q < 30.5 + (him - 251) / 4.4 ? "walk" : "stand", Math.min(him, 251 + Math.max(0, q - 30.5) * 4.4), NEAR_ROW, { ...m, fps: 4 });
  if (q >= 34 && q < meet) s.figure(PLATFORM, "baker", "walk", wait - ((q - 34) / 6) * (wait - her), NEAR_ROW, { ...m, flip: true, fps: 5 });
  if (q >= meet && q < left) {
    // They hold each other for a long moment; later they stand and talk, and now and then it happens again.
    const again = s.beat(47, 32);
    s.prop(PLATFORM, "case", him - 17, NEAR_ROW - 5);
    if (q < held || (again.r < 0.4 && again.f < 0.35)) s.prop(PLATFORM, `embrace${Math.floor(s.t * 0.7) % 2}`, him - 12, NEAR_ROW - 34);
    else {
      figure(s, PLATFORM, "home", "stand", him - 1, NEAR_ROW, m);
      s.figure(PLATFORM, "baker", "stand", her + 2, NEAR_ROW, { ...m, flip: true, shift: 0.6 });
    }
  }
  if (q >= left) {
    walk(s, "baker", q - left, her + 2, NEAR_EXIT, NEAR_ROW, { ...m, pace: 11 });
    walk(s, "home", q - left, him, NEAR_EXIT, NEAR_ROW, { ...m, pace: 11, shift: 0.4 });
  }
  hiss(s, q, 20, 28, 1.25);
}

/** Behind the counter by day; somebody buys something for the way now and then. */
function kiosk(s: Stage): void {
  const open = s.m.hour > 6.4 && s.m.hour < 21.4;
  if (!open) return void s.prop(ROOM, "shutter", 386, 172);
  const { f, r } = s.beat(13, 21);
  s.prop(ROOM, r < 0.4 && f < 0.5 ? "keeper1" : "keeper0", 389 + (r > 0.7 ? 6 : 0), 187);
  const guest = s.beat(95, 22);
  if (guest.r > 0.25 + 0.6 * s.crowd) return;
  const at = guest.f * 95;
  const who = PASSENGERS[Math.floor(chance(guest.n, 22) * 4)];
  const row = 232;
  if (walk(s, who, at, 505, 412, row, { size: "m", plane: ROOM })) return;
  if (at < 60) figure(s, ROOM, who, "shop", 412, row, { size: "m", flip: true });
  else walk(s, who, at - 60, 412, 505, row, { size: "m", plane: ROOM });
}

/** The lamplighter begins at the first post and works his way along the platform. */
function lamplighter(s: Stage): void {
  const round = s.lampRound();
  if (round === null || round > 3) return;
  const n = Math.max(0, Math.ceil(round));
  const spots = [{ x: 239, y: 221 }, { x: 272, y: 200 }, { x: 288, y: 192 }, { x: 297, y: 186 }] as const;
  const to = spots[n];
  const from = n === 0 ? { x: NEAR_EXIT, y: NEAR_ROW } : spots[n - 1];
  // Most of the time between two lamps he stands under one, with the pole up.
  const f = clamp((round - (n - 1)) * (n === 0 ? 1.6 : 3) - (n === 0 ? 0.3 : 0));
  const size = n === 0 ? "m" : "s";
  if (f < 1) s.figure(PLATFORM, "lamplighter", "walk", from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f, { size, flip: to.x < from.x, fps: 4 });
  else s.figure(PLATFORM, "lamplighter", "light", to.x, to.y, { size, flip: true });
}

// ---- animals

function pigeons(s: Stage, q: number): void {
  if (s.dark > 0.4) return;
  // On the roof of the waiting room, and in the iron of the vault.
  for (const [n, x, y] of [[0, 398, 137], [1, 405, 137], [2, 447, 137], [3, 276, 143], [4, 283, 141]] as const) {
    const { r, f } = s.beat(17 + n * 5, 60 + n);
    if (r < 0.7) s.figure(n < 3 ? ROOM : HALL, "pigeon", r < 0.3 && f < 0.4 ? "peck" : "stand", x, y, { flip: r > 0.35, shift: n, shade: n < 3 ? 0 : 1 });
  }
  // Three on the platform; they fly up when the train rolls in.
  for (let n = 0; n < 3; n++) {
    const { r, n: turn } = s.beat(26 + n * 7, 70 + n);
    const x = 208 + n * 21 + Math.round(12 * chance(turn, n, 5));
    const y = 236 + ((n * 5) % 9);
    const up = q + 7.5 - n * 0.5;
    if (up > 0 && up < 4) s.figure(PLATFORM, "pigeon", "fly", x + up * 34, y - up * 40, { size: "m", shift: n });
    else if (up <= 0 || q > STAND_S + 40) s.figure(PLATFORM, "pigeon", r < 0.6 ? "peck" : "stand", x, y, { size: "m", flip: r > 0.3, shift: n * 0.7 });
  }
}

/** In the quiet of the night a fox trots through the snow and over the rails beyond the hall. */
function fox(s: Stage, q: number): void {
  if ((s.m.hour > 5.2 && s.m.hour < 22.6) || (q > -70 && q < STAND_S + 40)) return;
  const long = 140;
  const { f, r } = s.beat(long, 41);
  if (r > 0.62) return;
  const at = f * long;
  const foot = Math.floor(s.t * 5) % 2 ? "a" : "b";
  const [run, rest] = [20, 12];
  const [x0, y0, x1, y1, x2, y2] = [70, 203, 196, 184, 266, 172];
  if (at < run) s.prop(VALLEY, `fox${foot}`, x0 + ((x1 - x0) * at) / run, y0 - 10 + ((y1 - y0) * at) / run);
  else if (at < run + rest) s.prop(VALLEY, "foxsit", x1 + 2, y1 - 10, at > run + 6 && at < run + 9);
  else if (at < run + rest + 12) s.prop(VALLEY, `foxs${foot}`, x1 + 4 + ((x2 - x1) * (at - run - rest)) / 12, y1 - 6 + ((y2 - y1) * (at - run - rest)) / 12);
  else if (at < run + rest + 32) {
    const x = 278 + (at - run - rest - 12) * 4;
    s.prop(HALL, `foxt${foot}`, x, 173);
  }
}

// ---- the lamps and the clock

function lamps(s: Stage, art: Art, q: number): void {
  // A train that rolls in moves the air, and the lamps with it.
  const gust = q > -16 && q < 26 ? ease((q + 16) / 12) * ease((26 - q) / 22) : 0;
  art.lamps.forEach(([left, right, y, scale], n) => {
    const on = s.lit(220 + n);
    const wide = Math.max(3, Math.round(0.62 * scale) | 1);
    [left, right].forEach((x, k) => {
      const swing = Math.sin(s.t * 2.2 + n * 0.9 + k) * (0.35 + 2.4 * gust) * (scale / 17);
      s.prop(POSTS, `lamp${n}${on ? "on" : "off"}`, Math.round(x - wide / 2 + swing), y);
    });
    if (on && n < 2) s.halo(TRACK, { x: (left + right) / 2, y: y + scale * 0.5, r: scale * 1.9, strength: 0.24, tint: [1, 0.8, 0.5] });
  });
}

function clock(s: Stage): void {
  const { hour } = s.m;
  const minute = Math.floor((hour % 1) * 60);
  const angle = (part: number) => (part - 0.25) * Math.PI * 2;
  s.ray(HALL, CLOCK.x, CLOCK.y, { angle: angle((hour % 12) / 12), length: 6, from: 2, to: 2, paint: "ink" });
  s.ray(HALL, CLOCK.x, CLOCK.y, { angle: angle(minute / 60), length: 9, from: 1, to: 1, paint: "ink" });
  s.box(HALL, CLOCK.x - 1, CLOCK.y - 1, 2, 2, "red");
}

export const place: PlaceModule = {
  planes: [{ depth: 0.5, picture: "hills" }, { depth: 1, picture: "hall" }, { depth: 1 }, { depth: 1, picture: "posts" }, { depth: 1 }, { depth: 1, picture: "room" }],
  sky: { top: 40, horizon: 146, path: [110, 400, 84], clouds: 300 },
  live(s) {
    const art = s.data as unknown as Art;
    const run = runAt(s.m.hour);
    const { q } = run;
    const meeting = s.here("baker");
    // The snow on the glass glows by day and goes dark in the evening; the drift keeps the footprints of the day.
    s.local(0, s.dark > 0.3);
    s.local(1, s.dark > 0.6);
    s.local(2, s.m.hour > 7.2);

    s.fireworks(0, { left: 100, right: 400, top: 88, ground: 146 });
    s.snow(VALLEY, { left: 60, right: 440, top: 84, bottom: 214 });
    s.snow(HALL, { share: 0.5, left: 60, right: 200, top: 140, bottom: 250, seed: 5 });
    fox(s, q);
    clock(s);
    signal(s, q);
    train(s, art, run);
    lamps(s, art, q);
    travellers(s, run, meeting !== null);
    if (meeting) reunion(s, meeting);
    else waiter(s, q);
    guard(s, run);
    lamplighter(s);
    pigeons(s, q);
    if (!run.empty || q < 30) {
      hiss(s, q, -2, 9);
      hiss(s, q, STAND_S, STAND_S + 5, 0.8);
    }
    kiosk(s);
    // The cat of the town spends the middle of the day beside the stove.
    if (s.m.hour > 9.2 && s.m.hour < 15.3) s.figure(ROOM, "cat", "curl", 449, 195, { flip: true });
    if (s.lit(202)) s.halo(ROOM, { x: 402, y: 176, r: 30, strength: 0.2, tint: [1, 0.82, 0.5] });
  },
};
