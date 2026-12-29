// The tram stop at the foot of a steep old street. A tram slides in, waits and rolls away; between two trams the street is quiet.
// Late at night only the shelter is lit, and on some nights a forgotten scarf lies on its bench.

import type { Paint } from "../paints";
import { chance, LAMP_PACE, scarfLeft, TRAM_EVERY_S, type Post } from "../town-core";
import type { PlaceModule, Stage } from "../types";

const HILL = 1;
const STREET = 2;
const RAILS = 3;
const PLATFORM = 4;
const FRONT = 5;
const EYE = 6;

/** Row of the platform people stand on, of the tram's floor, and of the road behind the rails. */
const FEET = 226;
const FLOOR = 208;
const ROAD = 204;
/** Columns: the tram's door while it stands, the bench, and where people come from. */
const DOOR = 318;
const BENCH = 196;
const WEST = 40;
const EAST = 540;
/** Steps a second of someone on foot, in art pixels. */
const PACE = 15;

/** The seconds of a run: the tram comes into sight, stands, sets off, is gone. */
const RUN = { seen: 8, stands: 28, leaves: 54, gone: 78, off: 33, on: 43 } as const;
const FAR_AWAY = 440;
const TRAM = { w: 188, door: 94, top: 151 } as const;
const HEAD_SEATS = [30, 49, 68, 111, 130, 149] as const;

const ramp = (x: number, from: number, to: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));
const between = (a: number, b: number, f: number) => a + (b - a) * f;

/** The run that is on now, also for those that began before the last tram went in. */
function runNow(s: Stage): { n: number; at: number; way: 1 | -1; serves: boolean } {
  const n = Math.floor(s.t / TRAM_EVERY_S);
  const at = s.t - n * TRAM_EVERY_S;
  const began = (s.m.hour - at / 3600 + 24) % 24;
  return { n, at, way: n % 2 === 0 ? 1 : -1, serves: began < 0.2 || began >= 5.15 };
}

/** Seconds since 1970 at an hour of this Thai day. */
const timeOf = (s: Stage, hour: number) => s.t + (hour - s.m.hour) * 3600;
/** The first moment at or after `t` when somebody can get off. */
const nextOff = (t: number) => Math.ceil((t - RUN.off) / TRAM_EVERY_S) * TRAM_EVERY_S + RUN.off;
/** The last moment before `t` when somebody can get on, with time for the doors to close. */
const lastOn = (t: number) => Math.floor((t - RUN.on - 10) / TRAM_EVERY_S) * TRAM_EVERY_S + RUN.on;

/** Someone on foot from one column to another; true once there. */
function walkTo(s: Stage, who: string, from: number, to: number, seconds: number, y = FEET, pose = "walk"): boolean {
  const gone = seconds * PACE;
  if (gone >= Math.abs(to - from)) return true;
  if (seconds >= 0) s.figure(PLATFORM, who, pose, from + Math.sign(to - from) * gone, y, { size: "m", flip: to < from });
  return false;
}

/** Out of the tram's door: a moment in the doorway, then down the step. True once on the platform. */
function stepOff(s: Stage, who: string, seconds: number): boolean {
  if (seconds < RUN.stands + 1 - RUN.off) return false;
  if (seconds < 1.4) s.figure(RAILS, who, "stand", DOOR, FLOOR, { size: "m" });
  else if (seconds < 2.4) s.figure(PLATFORM, who, "walk", DOOR + (seconds - 1.4) * 6, between(FLOOR + 6, FEET - 2, seconds - 1.4), { size: "m" });
  else return true;
  return false;
}
/** From where they wait through the door; they stay in sight until it closes. */
function stepOn(s: Stage, who: string, from: number, seconds: number, pose = "walk"): void {
  const way = Math.abs(DOOR - from) / PACE;
  if (seconds < way) walkTo(s, who, from, DOOR, seconds, FEET - 2, pose);
  else if (seconds < way + 0.8) s.figure(PLATFORM, who, "walk", DOOR, between(FEET - 4, FLOOR + 4, (seconds - way) / 0.8), { size: "m", flip: from > DOOR });
  else if (seconds < 10) s.figure(RAILS, who, "stand", DOOR, FLOOR, { size: "m", flip: true });
}

function tram(s: Stage): void {
  const { n, at, way, serves } = runNow(s);
  const lights = s.lit(210);
  const open = serves ? ramp(at, RUN.stands + 2, RUN.stands + 3.6) * (1 - ramp(at, RUN.leaves - 3.4, RUN.leaves - 1.8)) : 0;
  // light falls out of the open door on the snow
  if (lights && open > 0.5) for (let k = 0; k < 9; k++) s.box(PLATFORM, DOOR - 10 - k, 218 + k, 20 + 2 * k, 1, k < 5 ? "cream" : "peach", k > 6);
  if (!serves || at < RUN.seen || at > RUN.gone) return;
  const off =
    at < RUN.stands ? -FAR_AWAY * ((RUN.stands - at) / (RUN.stands - RUN.seen)) ** 2 : at > RUN.leaves ? FAR_AWAY * ((at - RUN.leaves) / (RUN.gone - RUN.leaves)) ** 2 : 0;
  const x = Math.round(DOOR - TRAM.door + off * way);
  s.prop(RAILS, lights ? "tramLit" : "tram", x, TRAM.top);
  HEAD_SEATS.forEach((seat, k) => {
    if (chance(n, k, 5) < 0.12 + 0.75 * s.crowd) s.prop(RAILS, `head${Math.floor(chance(n, k, 6) * 3)}`, x + seat, TRAM.top + 28, chance(n, k, 7) < 0.5);
  });
  s.prop(RAILS, "driver", way > 0 ? x + TRAM.w - 21 : x + 11, TRAM.top + 24, way < 0);
  if (lights) {
    s.halo(RAILS, { x: way > 0 ? x + TRAM.w - 5 : x + 5, y: TRAM.top + 44, r: 15, strength: 0.34 });
    s.halo(RAILS, { x: x + TRAM.w / 2, y: TRAM.top + 28, r: 120, strength: 0.13 });
  }
}

/** The two folding leaves, drawn after whoever stands in the doorway. */
function doors(s: Stage): void {
  const { at, serves, way } = runNow(s);
  if (!serves || at < RUN.seen || at > RUN.gone) return;
  const off =
    at < RUN.stands ? -FAR_AWAY * ((RUN.stands - at) / (RUN.stands - RUN.seen)) ** 2 : at > RUN.leaves ? FAR_AWAY * ((at - RUN.leaves) / (RUN.gone - RUN.leaves)) ** 2 : 0;
  const open = ramp(at, RUN.stands + 2, RUN.stands + 3.6) * (1 - ramp(at, RUN.leaves - 3.4, RUN.leaves - 1.8));
  const left = Math.round(DOOR - TRAM.door + off * way) + 84;
  const wide = Math.round(10 - 8 * open);
  const pane = s.lit(210) ? "cream" : "slate";
  for (const x of [left, left + 20 - wide]) {
    s.box(RAILS, x, TRAM.top + 16, wide, 41, "red");
    s.box(RAILS, x, TRAM.top + 16, wide, 1, "mauve");
    if (wide > 4) s.box(RAILS, x + 2, TRAM.top + 19, wide - 4, 18, pane);
    s.box(RAILS, x + (x === left ? wide - 1 : 0), TRAM.top + 16, 1, 41, "mauve");
  }
}

const PASSERS = ["p1", "p2", "p3", "p4"] as const;
/** Two of them get off on a given day, the other two get on, so that nobody is here twice. */
const pick = (s: Stage, gettingOn: boolean, r: number) => PASSERS[(s.m.day + (gettingOn ? 2 : 0) + (r < 0.5 ? 0 : 1)) % 4];
/** The unnamed one who gets off this run, and the one who has come to get on. */
function passers(s: Stage, taken: boolean): void {
  const { n, at, serves } = runNow(s);
  const busy = 0.15 + s.crowd;
  if (serves && at > RUN.stands && chance(n, 1) < busy * 0.8) {
    const who = pick(s, false, chance(n, 2));
    if (stepOff(s, who, at - RUN.off)) walkTo(s, who, DOOR + 6, EAST, at - RUN.off - 2.4, FEET);
  }
  for (const run of [n, n + 1]) {
    const seconds = s.t - run * TRAM_EVERY_S;
    if (taken || chance(run, 3) > busy || !(run === n ? serves : serves && s.tram)) continue;
    if (seconds > RUN.on + 10 || seconds < -36) continue;
    const who = pick(s, true, chance(run, 4));
    const spot = 362;
    if (seconds >= RUN.on) stepOn(s, who, spot, seconds - RUN.on);
    else if (walkTo(s, who, EAST, spot, seconds + 36)) s.figure(PLATFORM, who, "stand", spot, FEET, { size: "m", flip: true });
  }
}

/** Seconds since a stay began, and until it ends. */
const since = (s: Stage, post: Post) => (s.m.hour - post.from) * 3600;
const until = (s: Stage, post: Post) => (post.to - s.m.hour) * 3600;

function oldMan(s: Stage, post: Post): void {
  const came = since(s, post);
  const goes = until(s, post);
  const seat = { x: BENCH, y: FEET };
  if (goes < 14) {
    walkTo(s, "grandpa", seat.x, WEST, 14 - goes);
    s.figure(PLATFORM, "dog", "walk", seat.x + 24 - (14 - goes) * PACE, FEET + 2, { size: "m", flip: true });
    return;
  }
  if (!walkTo(s, "grandpa", WEST, seat.x, came)) {
    s.figure(PLATFORM, "dog", "walk", WEST - 26 + came * PACE, FEET + 2, { size: "m" });
    return;
  }
  // He plays a while, then rests his hands and strokes the dog.
  const song = s.beat(95, 21);
  const plays = song.f < 0.78;
  s.figure(PLATFORM, "grandpa", plays ? "guitar" : song.f < 0.9 ? "warm" : "sit", seat.x, seat.y, { size: "m" });
  const dog = s.beat(34, 22);
  s.figure(PLATFORM, "dog", dog.r < 0.3 ? "lie" : dog.r < 0.75 ? "sit" : dog.f < 0.3 ? "wag" : "look", 166, FEET + 3, { size: "m" });
  s.prop(PLATFORM, "cap", 226, FEET + 2);
  if (came < 60 || goes < 100) return;

  // Somebody stops to listen, and a coin falls into the cap.
  const guest = s.beat(95, 21);
  if (chance(guest.n, 23) > 0.35 + s.crowd) return;
  const at = guest.f * 95;
  const who = pick(s, false, chance(guest.n, 24));
  const spot = 258;
  if (at < 8) return;
  if (at < 58) {
    if (walkTo(s, who, EAST, spot, at - 8, FEET + 1)) s.figure(PLATFORM, who, "stand", spot, FEET + 1, { size: "m", flip: true });
    const fall = at - 54;
    if (fall > 0 && fall < 0.9) s.box(PLATFORM, between(spot - 6, 230, fall / 0.9), FEET - 14 - 8 * Math.sin(Math.PI * fall * 0.9) + 14 * (fall / 0.9), 1, 1, "amber");
  } else walkTo(s, who, spot, EAST, at - 58, FEET + 1);
}

function theDriver(s: Stage, post: Post, company: boolean): void {
  const spot = company ? 246 : 226;
  const leaves = lastOn(timeOf(s, post.to));
  const goes = s.t - leaves;
  if (goes >= 0) return stepOn(s, "driver", spot, goes);
  if (walkTo(s, "driver", EAST, spot, since(s, post))) s.figure(PLATFORM, "driver", company ? "talk" : "sit", spot, FEET, { size: "m", flip: true });
}

function theGirl(s: Stage, post: Post, scarf: boolean): boolean {
  if (post.act === "arrive") {
    const age = s.t - nextOff(timeOf(s, post.from));
    const goes = until(s, post);
    const reach = 2.4 + (DOOR + 6 - 214) / PACE;
    if (goes < 24) walkTo(s, "girl", 214, EAST, 24 - goes);
    else if (stepOff(s, "girl", age) && walkTo(s, "girl", DOOR + 6, 214, age - 2.4)) s.figure(PLATFORM, "girl", age < reach + 5 ? "stand" : "sit", age < reach + 5 ? 214 : 218, FEET, { size: "m", flip: age < reach + 5 });
    return scarf && age < reach + 3;
  }
  const spot = 344;
  const goes = s.t - lastOn(timeOf(s, post.to));
  if (goes >= 0) stepOn(s, "girl", spot, goes, "umbrella");
  else if (walkTo(s, "girl", EAST, spot, since(s, post), FEET, "umbrella")) s.figure(PLATFORM, "girl", "wait", spot, FEET, { size: "m", flip: true });
  return false;
}

function theWriter(s: Stage, post: Post): void {
  const spot = 206;
  if (until(s, post) < 12) walkTo(s, "writer", spot, WEST, 12 - until(s, post));
  else if (walkTo(s, "writer", WEST, spot, since(s, post))) {
    const { r } = s.beat(40, 31);
    s.figure(PLATFORM, "writer", r < 0.55 ? "write" : "sit", spot, FEET, { size: "m" });
  }
}

/** He clears the platform from left to right, resting now and then; the paving comes to light behind him. */
function theSweeper(s: Stage, post: Post): void {
  const whole = (post.to - post.from) * 3600;
  const done = since(s, post) / whole;
  if (!walkTo(s, "sweeper", WEST, 150, since(s, post), FEET + 3)) return;
  if (until(s, post) < 30) return void walkTo(s, "sweeper", 366, EAST, 30 - until(s, post), FEET + 3);
  const { f, r } = s.beat(26, 41);
  const rests = r < 0.3;
  const x = between(150, 366, ramp(done, 0.01, 0.98)) + (rests ? 0 : 12 * Math.sin(Math.PI * f));
  s.figure(PLATFORM, "sweeper", rests ? "rest" : "sweep", x, FEET + 3, { size: "m" });
}

/** Middle of the stairs at a row, as painted. */
const stairX = (y: number) => between(362, 330, ramp(y, 128, 201)) - 8 * ramp(y, 150, 201);
/** Someone on the stairs, smaller the higher they are. */
function climber(s: Stage, name: string, y: number, flip: boolean): void {
  s.prop(STREET, `${name}${y > 176 ? "L" : y > 150 ? "M" : "S"}${Math.floor(s.t * 3) % 2}`, stairX(y) - 3, y - (y > 176 ? 15 : y > 150 ? 11 : 7), flip);
}

function stairs(s: Stage): void {
  for (let n = 0; n < 4; n++) {
    const walk = s.beat(64 + n * 11, 50 + n);
    if (walk.r > s.crowd * 0.8) continue;
    const up = walk.n % 2 === 0;
    const f = Math.min(1, walk.f * 1.1);
    if (f < 1) climber(s, "abc"[(walk.n + n) % 3], up ? between(201, 131, f) : between(131, 201, f), !up);
  }
}

/** Under the shelter, at the post, at the foot of the stairs, half way, on top: he comes in time for each lamp and lights it. */
function lamplighter(s: Stage): void {
  const n = s.lampRound();
  if (n === null || n > 4.6) return;
  const next = Math.max(0, Math.ceil(n));
  // pixels still to go before he stands at the next lamp, with a moment left to raise the flame
  const left = Math.max(0, (next - 0.14 - n) * LAMP_PACE * 3600);
  const on = (plane: number, from: number, to: number, y: number, size: "s" | "m", rest: number, pace: number) => {
    const togo = Math.min(Math.abs(to - from), Math.max(0, (left - rest) * pace));
    s.figure(plane, "lamplighter", left > rest && togo === Math.abs(to - from) ? "stand" : togo > 0 ? "walk" : "light", to - Math.sign(to - from) * togo, y, { size, flip: to < from });
  };
  if (next === 0) on(PLATFORM, WEST, 190, FEET, "m", 0, PACE);
  else if (next === 1) on(PLATFORM, 190, 412, FEET, "m", 0, PACE);
  else if (next === 2) {
    // off the platform's end and back along the road
    if (left > 13) on(PLATFORM, 412, EAST, FEET, "m", 13, PACE);
    else on(STREET, 500, 364, ROAD, "s", 0, 10);
  } else if (next === 3) {
    if (left > 22) on(STREET, 364, 322, ROAD, "s", 22, 9);
    else climber(s, "l", between(158, 200, left / 22), false);
  } else climber(s, "l", next === 4 ? between(131, 158, Math.min(1, left / 18)) : between(131, 118, (n - 4) / 0.6), false);
}

/** A line over the stairs, out by day; the pieces stir a little. */
function washing(s: Stage): void {
  const line = (x: number) => Math.round(147 + 6 * (1 - ((x - 352) / 25) ** 2));
  for (let x = 327; x < 378; x += 3) s.box(STREET, x, line(x), 3, 1, "slate");
  for (const [x, w, h, paint] of WASHING) {
    const stir = s.beat(3.4, x).r < 0.35 ? 1 : 0;
    s.box(STREET, x, line(x) + 1, w, h - 2, paint);
    s.box(STREET, x + stir, line(x) + h - 1, w, 2, paint);
  }
}
const WASHING: readonly [x: number, w: number, h: number, paint: Paint][] = [
  [332, 7, 8, "teal"], [341, 3, 6, "red"], [346, 7, 7, "coral"], [355, 7, 9, "amber"], [364, 3, 6, "red"], [369, 5, 7, "teal"],
];

/** The hands show the real hour of the town. */
function clock(s: Stage): void {
  const at = { x: 276.5, y: 169.5 };
  const turn = (part: number) => part * Math.PI * 2 - Math.PI / 2;
  s.ray(PLATFORM, at.x, at.y, { angle: turn((s.m.hour % 12) / 12), length: 4, paint: "ink" });
  s.ray(PLATFORM, at.x, at.y, { angle: turn(s.m.hour % 1), length: 6.5, paint: "ink" });
}

export const place: PlaceModule = {
  planes: [{ depth: 0.45, picture: "far" }, { depth: 0.75, picture: "street" }, { depth: 0.9 }, { depth: 1, picture: "platform" }, { depth: 1.25, picture: "front" }, { depth: 1.8 }],
  sky: { top: 66, horizon: 142, path: [150, 420, 80], clouds: 60 },
  live(s) {
    const { hour } = s.m;
    s.fireworks(HILL - 1, { left: 170, right: 400, top: 80, ground: 140 });
    s.local(1, s.dark > 0.35);
    s.local(2, s.dark > 0.7);
    for (let n = 0; n < 3; n++) s.local(4 + n, hour > 7 + 0.36 * (n + 1) || hour < 4.6);
    // footprints before the platform until new snow has filled them
    if ((hour > 6.15 && hour < 9) || (hour > 13 && hour < 22.4)) for (let k = 0; k < 17; k++) s.box(PLATFORM, 262 + k * 9, 231 - k * 0.25 + (k % 2) * 3, 3, 1, s.dark > 0.5 ? "peri" : "haze");
    for (const [x, y] of s.data.smoke as [number, number][]) s.smoke(STREET, x, y, { inks: ["mist", "haze"], strength: 0.4 + 0.6 * s.crowd });

    if (s.lit(202)) for (let k = 0; k < 7; k++) s.box(STREET, 454 - k, 202 + k, 38 + 2 * k, 1, k < 4 ? "cream" : "peach", k > 4);

    stairs(s);
    if (s.crowd > 0) s.stroll(STREET, { y: ROAD, from: 20, to: 540, who: PASSERS, every: 16, pace: 9, seed: 6 });
    s.snow(STREET, { share: 0.7 });
    if (hour > 9.2 && hour < 16.4) washing(s);
    lamplighter(s);
    tram(s);

    const man = s.here("grandpa");
    const driver = s.here("driver");
    const girl = s.here("girl");
    const writer = s.here("writer");
    const sweeper = s.here("sweeper");
    clock(s);
    let scarf = scarfLeft(s.m) && !girl;
    if (girl) scarf = theGirl(s, girl, scarfLeft({ ...s.m, hour: 5 }));
    if (scarf) s.prop(PLATFORM, "scarf", 198, 210);
    else if (hour > 1 && hour < 4.4 && !scarfLeft(s.m)) s.figure(PLATFORM, "cat", "curl", 206, 213, { size: "m" });
    if (writer) theWriter(s, writer);
    if (man) oldMan(s, man);
    if (driver) theDriver(s, driver, man !== null);
    if (sweeper) theSweeper(s, sweeper);
    const singers = s.here("singers");
    if (singers) singers3(s, singers);
    passers(s, girl !== null || driver !== null);
    doors(s);

    if (hour > 8.4 && hour < 15.6 && !sweeper) pigeons(s);

    if (s.lit(220)) s.halo(PLATFORM, { x: 198, y: 180, r: 74, strength: 0.3, tint: [1, 0.74, 0.42] });
    if (s.lit(221)) s.halo(PLATFORM, { x: 421, y: 168, r: 22, strength: 0.28 });
    if (s.lit(222)) s.halo(STREET, { x: 372, y: 172, r: 17, strength: 0.24 });
    if (s.lit(223)) s.halo(STREET, { x: 333, y: 138, r: 12, strength: 0.22 });
    s.snow(FRONT, { share: 0.8, big: 0.4 });
    s.specks(EYE, 9);
  },
};

/** Pigeons by day, before the platform: they come down, walk about pecking and leave together. */
function pigeons(s: Stage): void {
  const { f, r } = s.beat(62, 61);
  if (r > 0.7) return;
  const seconds = f * 62;
  const air = Math.max(0, 5 - seconds, seconds - 55);
  for (let k = 0; k < 3; k++) {
    const x = 300 + k * 15 + 2 * Math.floor(s.beat(7 + k, k).r * 3);
    const y = 238 + (k % 2) * 3;
    if (air > 0) s.figure(PLATFORM, "pigeon", "fly", x + (seconds < 5 ? -1 : 1) * air * 34, y - air * 36, { size: "m", shift: k * 0.3 });
    else s.figure(PLATFORM, "pigeon", s.beat(4, 70 + k).r < 0.5 ? "peck" : "stand", x, y, { size: "m", flip: k === 1, shift: k });
  }
}

/** Three singers with their books and a lantern on the ground. */
function singers3(s: Stage, post: Post): void {
  const came = since(s, post);
  const goes = until(s, post);
  for (let k = 0; k < 3; k++) {
    const x = 150 + k * 22;
    const y = FEET + 3 + (k % 2) * 2;
    if (goes < 14) walkTo(s, `singer${k + 1}`, x, WEST, 14 - goes, y);
    else if (walkTo(s, `singer${k + 1}`, WEST - 20 + k * 20, x, came, y)) s.figure(PLATFORM, `singer${k + 1}`, "sing", x, y, { size: "m", shift: k * 0.7 });
  }
  if (came > 14 && goes > 14) s.prop(PLATFORM, "lantern", 222, FEET);
}
