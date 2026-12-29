// The market square. Swept before dawn, stalls by day, lights and singing in the evening; at two in the morning a cat has it to itself.

import { chance, crowd, momentAt, type Post } from "../town-core";
import type { FigureOptions, PlaceModule, Stage } from "../types";

const TOWN = 2;
const SQUARE = 3;
const FRONT = 4;
const NEAR = 5;
const EYE = 6;

/** Where people come into the picture and leave it. */
const LEFT = 52;
const RIGHT = 508;
const PASSERS = ["p1", "p2", "p3", "p4"] as const;

type Point = [x: number, y: number];
interface Art {
  smoke: Point[];
  lamps: Point[];
  posts: Point[];
  stalls: Point[];
  tree: Point;
  fountain: Point;
  clock: Point;
  /** Left end, first row, height of a lane, width of a tile, tiles in a lane. */
  lanes: [number, number, number, number, number];
  lantern: Point;
  bench: Point;
}

const ramp = (x: number, from: number, to: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));
const between = (h: number, from: number, to: number) => (from < to ? h >= from && h < to : h >= from || h < to);

// ---- people of the town on a visit

export interface Visit {
  plane: number;
  y: number;
  /** Columns where they like to stand. */
  stops: readonly number[];
  /** Column where they come in and go out again. */
  edge: number;
  /** Seconds from one stop to the next, the walk included. */
  every: number;
  seed: number;
  pace?: number;
  walk?: string;
  /** Pose while standing, by the number of the stop. */
  rest?: (n: number) => string;
  size?: FigureOptions["size"];
}

/** Lets somebody wander from stop to stop; they walk in when their stay begins and out before it ends. */
export function visit(s: Stage, who: string, post: Post, o: Visit): { x: number; walks: boolean; flip: boolean } {
  const pace = o.pace ?? (o.size === "m" ? 13 : 8);
  const { n, f } = s.beat(o.every, o.seed);
  const stop = (k: number) => Math.floor(chance(k, o.seed, 7) * o.stops.length);
  const [a, b] = [o.stops[stop(n - 1)], o.stops[stop(n)]];
  const gone = f * o.every * pace;
  let x = a + Math.sign(b - a) * Math.min(gone, Math.abs(b - a));
  let walks = gone < Math.abs(b - a);
  let flip = b === a ? chance(n, o.seed, 8) < 0.5 : b < a;
  const right = o.edge > x;
  const inside = Math.min(s.m.hour - post.from, post.to - s.m.hour) * 3600 * pace;
  if (inside < Math.abs(o.edge - x)) {
    x = right ? o.edge - inside : o.edge + inside;
    walks = true;
    flip = right === s.m.hour - post.from < post.to - s.m.hour;
  }
  s.figure(o.plane, who, walks ? (o.walk ?? "walk") : (o.rest?.(n) ?? "stand"), x, o.y, { flip, size: o.size, shift: o.seed });
  return { x, walks, flip };
}

/** Somebody or some animal at one moment. */
export interface Spot {
  x: number;
  y: number;
  pose: string;
  flip?: boolean;
}

const SETTLE_S = 9;

/** Leads over from the way in to what they do here, and back to the way out: a few steps instead of a jump. */
export function settle(spot: Spot, since: number, left: number, [x, y]: readonly [x: number, y: number]): Spot {
  const u = Math.min(since, left) / SETTLE_S;
  if (u >= 1) return spot;
  const at = { x: x + (spot.x - x) * u, y: y + (spot.y - y) * u };
  return { ...at, pose: "walk", flip: spot.x < x === since < left };
}

/** An animal that comes at one hour, stays on its place and goes at another; null while it is away. */
export function guest(h: number, from: number, to: number, goal: number, edge: number, pace: number): { x: number; since: number; walks: boolean; flip: boolean } | null {
  if (!between(h, from, to)) return null;
  const since = ((h - from + 24) % 24) * 3600;
  const left = ((to - h + 24) % 24) * 3600;
  const gone = Math.min(since, left) * pace;
  const walks = gone < Math.abs(goal - edge);
  return { x: walks ? edge + Math.sign(goal - edge) * gone : goal, since, walks, flip: goal < edge === since < left };
}

// ---- the market

/** 0 shuttered, 1 open; the stalls open one after another in the morning and close the same way. */
function openness(s: Stage, k: number): number {
  const { hour, month, date } = s.m;
  const feast = month === 12 && (date === 24 || date === 25 || date === 31);
  // Into the new year nobody shuts.
  if (month === 1 && date === 1 && hour < 1.5) return 1 - ramp(hour, 0.8 + k * 0.13, 0.812 + k * 0.13);
  const [opens, shuts] = [8 + k * 0.21, (date === 31 && feast ? 24 : feast ? 23.1 : 21.4) + k * 0.13];
  return Math.min(ramp(hour, opens, opens + 0.012), 1 - ramp(hour, shuts, shuts + 0.012));
}

function market(s: Stage, stalls: readonly Point[]): void {
  stalls.forEach(([x, y], k) => {
    const open = openness(s, k);
    const lit = open > 0 && !between(s.m.hour, 3, 15.7);
    s.local(4 + k, lit);
    const look = `${k}${lit ? 1 : 0}`;
    s.prop(SQUARE, `stall${look}`, x, y - 49);
    if (open > 0) {
      const { n, f } = s.beat(11 + k * 2, k + 60);
      const at = (i: number) => Math.round((chance(i, k, 61) - 0.5) * 12);
      s.prop(SQUARE, `keep${k}`, x + 20 + at(n - 1) + (at(n) - at(n - 1)) * Math.min(1, f * 7), y - 23, chance(n, k, 62) < 0.5);
    }
    if (open < 1) {
      const high = Math.round(17 * (1 - open));
      s.box(SQUARE, x + 4, y - 31, 40, high, "mauve");
      for (let q = 2; q < high; q += 4) s.box(SQUARE, x + 4, y - 31 + q, 40, 1, "plum");
    }
    s.prop(SQUARE, open > 0 ? `counter${look}` : "bare", x, y - 15);
    if (open === 1 && k % 3 === 0) s.smoke(SQUARE, x + (k ? 36 : 9), y - 17, { size: 3, pace: 0.16, inks: ["mist", "white"], strength: 0.9 });
  });
}

/** Townspeople who come, stand for a while before a stall, the tree or the singers, and go on. */
function shoppers(s: Stage, stalls: readonly Point[], tree: Point): void {
  const singing = s.here("singers");
  for (let k = 0; k < 11; k++) {
    const every = 84 + k * 7;
    const { n, f } = s.beat(every, k + 20);
    const roll = (i: number) => chance(n, k, 30 + i);
    if (roll(0) > crowd(momentAt((s.t - f * every) * 1000)) * 1.1) continue;
    const y = 219 + k * 0.7;
    const stall = Math.floor(roll(1) * stalls.length);
    const listens = singing && roll(2) < 0.35;
    const looks = roll(2) > 0.74 || openness(s, stall) < 1;
    const goal = listens ? 142 + roll(3) * 38 : looks ? tree[0] + (roll(3) < 0.5 ? -1 : 1) * (14 + roll(4) * 24) : stalls[stall][0] + 8 + roll(3) * 32;
    const [start, end] = [roll(5) < 0.5 ? LEFT : RIGHT, roll(6) < 0.5 ? LEFT : RIGHT];
    const pace = 7.5 + roll(7) * 2;
    const t = f * every;
    const arrives = Math.abs(goal - start) / pace;
    const leaves = every - Math.abs(end - goal) / pace;
    const who = PASSERS[Math.floor(roll(8) * PASSERS.length)];
    if (t < arrives) s.figure(SQUARE, who, "walk", start + Math.sign(goal - start) * t * pace, y, { flip: goal < start, shift: k });
    else if (t > leaves) s.figure(SQUARE, who, "walk", goal + Math.sign(end - goal) * (t - leaves) * pace, y, { flip: end < goal, shift: k });
    else s.figure(SQUARE, who, listens || looks ? "stand" : "shop", goal, y, { flip: listens ? true : looks ? goal > tree[0] : roll(4) < 0.5, shift: k * 3 });
  }
}

// ---- those with a day of their own

const SWEEP_FROM = 4.8;
const SWEEP_TO = 6.95;
const LANES = 5;

/** The paving comes out from under the night's snow, lane by lane, and is trodden white again when the evening crowd arrives. */
function sweeping(s: Stage, [left, top, high, wide, tiles]: Art["lanes"]): void {
  const h = s.m.hour;
  const done = ramp(h, SWEEP_FROM + 0.03, SWEEP_TO) * LANES;
  if (h > SWEEP_FROM && h < 18.6) {
    for (let lane = 0; lane < LANES; lane++) {
      const clear = ramp(done, lane, lane + 1) * tiles;
      for (let k = 0; k < clear; k++) {
        const at = lane % 2 ? tiles - 1 - k : k;
        if (h < 15.6 + 3 * chance(at, lane, 71)) s.prop(SQUARE, `clear${lane}_${at}`, left + at * wide - 4, top + lane * high - 1);
      }
    }
  }
  const post = s.here("sweeper");
  if (!post) return;
  const lane = Math.min(LANES - 1, Math.floor(done));
  const f = Math.min(1, done - lane);
  const way = lane % 2 ? -1 : 1;
  const span = tiles * wide;
  let x = way > 0 ? left + f * span : left + span - f * span;
  const y = top + (lane + 1) * high;
  const seconds = Math.min(h - post.from, post.to - h) * 3600;
  const walks = seconds * 9 < Math.abs(x - LEFT);
  if (walks) x = LEFT + seconds * 9;
  const rests = s.beat(47, 12).r < 0.22;
  s.figure(FRONT, "sweeper", walks ? "walk" : rests ? "rest" : "sweep", x, y, { flip: walks ? h - post.from > 1 : way < 0 });
}

/** He comes with his cart, fills it with empty crates or sits down on the rim of the fountain; the dog is with him. */
function oldMan(s: Stage, [fx, fy]: Point): void {
  const post = s.here("grandpa");
  if (!post) return;
  const works = post.act === "work";
  const cart = works ? 352 : fx + 52;
  const y = works ? 240 : fy + 5;
  const pace = 8;
  const handle = cart + 24;
  const way = (RIGHT + 20 - handle) / pace;
  const since = (s.m.hour - post.from) * 3600 - way;
  const left = (post.to - s.m.hour) * 3600 - way;
  const stay = (s.m.hour - post.from) / (post.to - post.from);
  // In he pushes it before him, out he pulls it behind him.
  const off = Math.max(0, -Math.min(since, left)) * pace;
  s.prop(FRONT, "cart", cart + off - 14, y - 13);
  const load = works ? Math.floor(stay * 7) : 5;
  for (let k = 0; k < load; k++) s.prop(FRONT, "crate", cart + off - 11 + (k % 2) * 9, y - 17 - (k >> 1) * 5);
  const pile = 418;
  if (works) for (let k = 0; k < 6 - load; k++) s.prop(SQUARE, "crate", pile + (k % 2) * 9, 217 - (k >> 1) * 5);
  if (off > 0) {
    const flip = since < left;
    s.figure(FRONT, "grandpa", flip ? "push" : "walk", handle + off, y, { flip });
    s.figure(FRONT, "dog", "walk", handle + off + 20, y + 2, { flip });
    return;
  }
  let man: Spot;
  let dog: Spot;
  if (works) {
    // Round by round: over to the stalls, a crate on the arm, back again, a rest.
    const walk = (pile - 2 - handle) / pace;
    const at = s.beat(46, 14).f * 46;
    if (at < walk) man = { x: handle + at * pace, y: y - 4, pose: "walk" };
    else if (at < walk + 4) man = { x: pile - 2, y: y - 4, pose: "pat" };
    else if (at < walk * 2 + 4) man = { x: pile - 2 - (at - walk - 4) * pace, y: y - 4, pose: "carry", flip: true };
    else man = { x: handle, y: y - 4, pose: "stand", flip: at < walk * 2 + 10 };
    const { r, f } = s.beat(17, 15);
    dog = { x: cart + 10, y: y + 3, pose: r < 0.45 ? "lie" : r < 0.8 ? "sit" : f < 0.3 ? "wag" : "look" };
  } else {
    const { r } = s.beat(14, 16);
    man = { x: fx + 20, y: fy + 4, pose: post.act === "guitar" ? "guitar" : r < 0.3 ? "drink" : "sit" };
    dog = { x: fx + 2, y: fy + 7, pose: r > 0.85 ? "wag" : r > 0.5 ? "sit" : "lie" };
  }
  man = settle(man, since, left, [handle, y]);
  dog = settle(dog, since, left, [handle + 20, y + 2]);
  s.figure(FRONT, "grandpa", man.pose, man.x, man.y, { flip: man.flip });
  s.figure(FRONT, "dog", dog.pose, dog.x, dog.y, { flip: dog.flip });
}

function townsfolk(s: Stage): void {
  const walker = (who: "driver" | "baker" | "writer" | "girl", y: number, seed: number, edge: number, stops: readonly number[]) => {
    const post = s.here(who);
    if (!post) return;
    const umbrella = who === "girl" && s.weather.snow > 0.35;
    visit(s, who, post, { plane: FRONT, y, stops, edge, every: 52, seed, walk: umbrella ? "umbrella" : "walk", rest: () => (umbrella ? "wait" : "stand") });
  };
  walker("driver", 236, 41, RIGHT, [270, 330, 372, 402]);
  walker("baker", 233, 42, RIGHT, [262, 300, 344, 396]);
  walker("writer", 238, 43, LEFT, [168, 262, 300, 340]);
  walker("girl", 235, 44, RIGHT, [256, 298, 336, 390]);
  const kid = s.here("kid");
  if (kid) {
    const { x, walks, flip } = visit(s, "kid", kid, { plane: FRONT, y: 243, stops: [268, 306, 334, 380], edge: RIGHT, every: 31, seed: 45, rest: (n) => (n % 3 ? "up" : "cheer") });
    // A balloon on odd days, the sled behind on the others.
    if (s.m.day % 2) {
      const sway = Math.round(Math.sin(s.t * 0.9) * 1.4);
      for (let q = 0; q < 18; q++) s.box(FRONT, x + (flip ? -2 : 2) + Math.round((sway * q) / 17), 235 - q, 1, 1, "slate");
      s.prop(FRONT, "balloon", x + (flip ? -2 : 2) - 2 + sway, 211);
    } else {
      const at = flip ? 8 : -20;
      s.prop(FRONT, "sled", x + at, 242, flip);
      if (walks) s.box(FRONT, flip ? x + 3 : x - 9, 238, 6, 1, "slate");
    }
  }
}

function lamplighter(s: Stage, posts: readonly Point[]): void {
  const at = s.lampRound();
  if (at === null || at > posts.length + 0.6) return;
  const next = Math.min(posts.length, Math.max(0, Math.ceil(at)));
  const spot = (k: number) => (k < 0 ? LEFT : k < posts.length ? posts[k][0] - 7 : RIGHT);
  // He stays a moment under the lamp he has lit, then walks on and lifts the pole to the next.
  const seconds = (at - (next - 1)) * 72 - 9;
  const x = Math.min(spot(next), spot(next - 1) + Math.max(0, seconds) * 8);
  const walks = seconds > 0 && x < spot(next);
  s.figure(SQUARE, "lamplighter", walks ? "walk" : "light", x, 216);
}

function singers(s: Stage): void {
  const post = s.here("singers");
  if (!post) return;
  const inside = Math.min(s.m.hour - post.from, post.to - s.m.hour) * 3600 * 8;
  [108, 118, 128].forEach((goal, k) => {
    const x = Math.min(goal, 82 + inside - k * 3);
    const walks = x < goal;
    s.figure(TOWN, `singer${k + 1}`, walks ? "walk" : "sing", x, 203 + (k === 1 ? 2 : 0), { flip: walks && s.m.hour - post.from > 0.1, shift: k * 0.4 });
  });
}

function animals(s: Stage, art: Art): void {
  const h = s.m.hour;
  if (between(h, 7.4, 16.4)) {
    for (let k = 0; k < 6; k++) {
      const every = 23 + k * 5;
      const { n, f } = s.beat(every, k + 80);
      const spot = (i: number): Point => [292 + chance(i, k, 81) * 62, 243 + k * 1.6];
      const [a, b] = [spot(n - 1), spot(n)];
      const hop = Math.min(1, (f * every) / 1.6);
      const x = a[0] + (b[0] - a[0]) * hop;
      if (hop < 1) s.figure(FRONT, "pigeon", "fly", x, a[1] - Math.sin(hop * Math.PI) * 9, { flip: b[0] < a[0], shift: k, shade: 1 });
      else s.figure(FRONT, "pigeon", chance(n, k, 82) < 0.7 ? "peck" : "stand", x, b[1], { flip: chance(n, k, 83) < 0.5, shift: k * 1.7, shade: 1 });
    }
  }
  // On some nights the cat sits under the lamp, on others on the back of the bench with the whole square before it.
  if (chance(h < 12 ? s.m.day - 1 : s.m.day, 91) < 0.5) {
    const cat = guest(h, 22.8, 4.6, art.posts[0][0] - 9, LEFT, 9);
    const { r, f } = s.beat(90, 90);
    if (cat) s.figure(SQUARE, "cat", cat.walks ? "walk" : r > 0.8 && f < 0.04 ? "stretch" : "sit", cat.x, art.posts[0][1] + 6, { flip: cat.walks && cat.flip });
    return;
  }
  const [bx, by] = [art.bench[0] + 38, art.bench[1] - 2];
  const cat = guest(h, 22.8, 4.6, bx - 30, LEFT, 16);
  if (!cat) return;
  // A leap of a second takes it up from the snow.
  const up = Math.min(1, Math.max(0, cat.since - (bx - 30 - LEFT) / 16));
  if (cat.walks || up < 1) s.figure(NEAR, "cat", "walk", cat.x + 30 * up, 258 + (by - 258) * up - Math.sin(up * Math.PI) * 12, { size: "m", flip: cat.flip });
  else s.figure(NEAR, "cat", "back", bx, by, { size: "m" });
}

export const place: PlaceModule = {
  planes: [{ depth: 0.45, picture: "far" }, { depth: 0.75, picture: "town" }, { depth: 1, picture: "square" }, { depth: 1.08, picture: "fountain" }, { depth: 1.5, picture: "near" }, { depth: 1.9 }],
  sky: { top: 60, horizon: 140, path: [160, 440, 80], clouds: 96 },
  live(s) {
    const art = s.data as unknown as Art;
    const { hour: h, month, date } = s.m;
    s.fireworks(0, { left: 160, right: 420, top: 84, ground: 150 });

    // After midnight one street lamp is enough; the tree stays lit until morning.
    const late = between(h, 0.6, 5.4);
    s.local(0, s.lit(221) && !late);
    s.local(1, s.lit(222) && !late);
    s.local(3, between(h, 16.6, 7));

    const turn = Math.PI * 2;
    s.ray(TOWN, art.clock[0] + 0.5, art.clock[1] + 0.5, { angle: ((h % 12) / 12) * turn - turn / 4, length: 4, paint: "ink" });
    s.ray(TOWN, art.clock[0] + 0.5, art.clock[1] + 0.5, { angle: (h % 1) * turn - turn / 4, length: 6, paint: "ink" });
    for (const [x, y] of art.smoke) s.smoke(TOWN, x, y, { inks: ["mist", "haze"], strength: 0.5 + 0.5 * s.crowd });
    s.stroll(TOWN, { y: 206, from: 136, to: RIGHT, who: PASSERS, every: 26, seed: 5, shade: 1 });
    singers(s);

    if (month === 12 && date === 25) s.prop(SQUARE, "presents", art.tree[0] - 18, art.tree[1] - 5);
    market(s, art.stalls);
    sweeping(s, art.lanes);
    shoppers(s, art.stalls, art.tree);
    lamplighter(s, art.posts);
    s.snow(SQUARE, { share: 0.6 });

    oldMan(s, art.fountain);
    townsfolk(s);
    animals(s, art);
    s.stroll(FRONT, { y: 250, from: LEFT, to: RIGHT, who: PASSERS, every: 34, seed: 8, busy: s.crowd * 0.8 });
    s.snow(FRONT, { share: 0.5, big: 0.5 });

    if (s.lit(214)) s.halo(SQUARE, { x: art.tree[0] + 0.5, y: 110, r: 17, strength: 0.32, tint: [1, 0.88, 0.55] });
    [220, 211, 212].forEach((circuit, k) => {
      if (s.lit(circuit)) s.halo(SQUARE, { x: art.lamps[k][0], y: art.lamps[k][1], r: 15, strength: 0.3, tint: [1, 0.8, 0.48] });
    });
    if (s.lit(201)) s.halo(NEAR, { x: art.lantern[0], y: art.lantern[1], r: 19, strength: 0.28, tint: [1, 0.76, 0.42] });
    if (s.lit(204)) s.halo(TOWN, { x: 117, y: 186, r: 20, strength: 0.18, tint: [1, 0.76, 0.42] });
    s.specks(EYE, 8);
  },
};
