// The old man's bridge from across the water. His arch glows left of the middle, the river mirrors it, the snowy bank is ours.

import type { Paint } from "../paints";
import { chance, CLIMB_S, isFireworks, rocketsAt, whereIs, type Moment, type Post } from "../town-core";
import type { PlaceModule, Stage } from "../types";
import { backSoon, feast, visited } from "./bridge";

const DECK = 2;
const BRIDGE = 3;
const AIR = 4;
/** Light on the river lies over the mirrored bridge, under whatever swims. */
const BRIDGE_WATER = AIR;
const NEAR = 5;
/** First row of the river, the floor of the hollow, the path in front of it, the feet of whoever crosses the bridge. */
const WATER = 206;
const FLOOR = 196;
const PATH = 199;
const ROADWAY = 141;
const DRUM = { x: 214, y: 187 };
const LAMPS = [131, 254, 381, 482];
const CART_AT = 153;

type Key = readonly [second: number, x: number];
/** Where somebody is on a way given as moments and places, and whether they are walking (1 to the right, -1 to the left). */
function along(keys: readonly Key[], second: number): { x: number; way: -1 | 0 | 1; pace: number } {
  let n = 0;
  while (n + 2 < keys.length && keys[n + 1][0] <= second) n++;
  const [[from, a], [to, b]] = [keys[n], keys[n + 1]];
  const f = Math.min(1, Math.max(0, (second - from) / (to - from)));
  return { x: a + (b - a) * f, way: a === b || f <= 0 || f >= 1 ? 0 : b > a ? 1 : -1, pace: Math.abs(b - a) / (to - from) };
}
/** Seconds since a stay began, and how long it lasts altogether. */
const stay = (post: Post, m: Moment): [now: number, all: number] => [(m.hour - post.from) * 3600, (post.to - post.from) * 3600];
/** Steps a second that fit a pace, so that nobody slides. */
const steps = (pace: number, tall: "s" | "m" = "s") => Math.max(1.5, (6 * pace) / (tall === "s" ? 15 : 24));

/** What burns and who sits under the arch. Seen from here everything is the other way round than from inside. */
function hollow(s: Stage, home: Post): void {
  const { act } = home;
  const [now] = stay(home, s.m);
  const nobody = backSoon(s.m);
  const strength = nobody ? 0.7 : act === "light" ? Math.min(1, 0.25 + now / 700) : act === "wake" ? 0.55 : act === "sleep" ? 0.8 : 1;
  s.local(0, strength > 0.4);
  s.local(1, s.beat(0.5, 1).r > 0.25);
  s.local(2, strength > 0.6 && s.beat(0.7, 2).r > 0.2);
  s.prop(BRIDGE, "parked", CART_AT, FLOOR - 22, true);
  if (act !== "guitar") s.prop(BRIDGE, "guitar", 178, FLOOR - 12);

  if (nobody) s.prop(BRIDGE, "fold", 183, FLOOR - 9);
  else if (act === "sleep") {
    s.prop(BRIDGE, "sleeper", 181, FLOOR - 8);
    s.figure(BRIDGE, "dog", "lie", 184, FLOOR + 1);
  } else {
    if (act !== "wake") s.prop(BRIDGE, "fold", 183, FLOOR - 9);
    const { r, f } = s.beat(9, 4);
    const driver = act === "company" && visited(s.m);
    if (act === "light") s.figure(BRIDGE, "grandpa", "pat", 201, FLOOR + 1, { fps: 0.8 });
    else if (act === "guitar") s.figure(BRIDGE, "grandpa", "guitar", 201, FLOOR + 1, { fps: 2 });
    else if (act === "company") s.figure(BRIDGE, "grandpa", r < 0.3 && f < 0.5 ? "drink" : r > 0.7 ? "warm" : "sit", 201, FLOOR + 1);
    else s.figure(BRIDGE, "grandpa", act === "wake" ? "sit" : "warm", 201, FLOOR + 1, { fps: 0.7 });
    if (driver) {
      const turn = s.beat(11, 6);
      s.figure(BRIDGE, "driver", turn.r < 0.28 && turn.f < 0.45 ? "drink" : turn.r > 0.62 ? "talk" : "sit", 229, FLOOR + 1, { flip: true, shift: 0.7 });
    }
    if (driver && feast(s.m)) s.figure(BRIDGE, "baker", "sit", 187, FLOOR + 1, { shift: 1.3 });
    else s.figure(BRIDGE, "dog", act === "guitar" ? "look" : act === "wake" ? "wag" : r > 0.86 ? "sit" : "lie", 189, FLOOR + 2);
  }
  s.flame(BRIDGE, DRUM.x + 0.5, DRUM.y, 13, 21, strength * (0.85 + 0.2 * s.beat(0.3, 7).r));
  s.halo(BRIDGE, { x: DRUM.x, y: 184, r: 46, strength: 0.26 * strength, tint: [1, 0.5, 0.22] });
  s.halo(BRIDGE, { x: DRUM.x, y: 224, r: 26, strength: 0.13 * strength, tint: [1, 0.5, 0.22] });
}

/** He pushes his cart along the ledge, out in the morning and back at dusk; half way he stops to look at the water. */
function onTheLedge(s: Stage, post: Post): void {
  const [now, all] = stay(post, s.m);
  const out = s.m.hour < 12;
  const way: Key[] = out ? [[0, 176], [40, 176], [58, 114], [all - 32, 114], [all, -24]] : [[0, -24], [32, 114], [all - 60, 114], [all - 48, 147], [all, 147]];
  const he = along(way, now);
  const parked = !out && now > all - 48;
  const step = Math.floor(s.t * 2.5) % 3;
  s.prop(BRIDGE, "fold", 183, FLOOR - 9);
  const x = parked ? along([[all - 44, 147], [all - 32, 196], [all, 196]], now) : he;
  const right = !out;
  s.prop(BRIDGE, he.way ? `cart${step}` : parked ? "parked" : "cart0", parked ? CART_AT : right ? he.x + 6 : he.x - 32, (parked ? FLOOR : PATH) - 22, right);
  const { r } = s.beat(14, 8);
  const pose = parked ? (x.way ? "walk" : "warm") : he.way ? "push" : r < 0.2 ? "pat" : "stand";
  s.figure(BRIDGE, "grandpa", pose, x.x, parked ? FLOOR + 1 : PATH, { flip: !right, fps: x.way || he.way ? steps(5) : undefined });
  const dog = he.way ? he.x + (right ? -16 : 18) : he.x + (right ? 13 : -13);
  s.figure(BRIDGE, "dog", he.way ? "walk" : r < 0.2 ? "wag" : "sit", dog, PATH + 1, { flip: !right, fps: he.way ? steps(7) : undefined });
}

/** At dusk he goes from lamp to lamp; each lights as he reaches it. */
function lamplighter(s: Stage): void {
  const n = s.lampRound();
  if (n === null || n > 6) return;
  const at = Math.floor(n);
  const f = n - at;
  const post = (k: number) => LAMPS[k] ?? (k < 0 ? LAMPS[0] + 110 * k : LAMPS[3] + 60 * (k - 3));
  const going = f > 0.18 && f < 0.86;
  const x = post(at) + (post(at + 1) - post(at)) * Math.min(1, Math.max(0, (f - 0.18) / 0.68));
  s.figure(DECK, "lamplighter", going ? "walk" : "light", x - 5, ROADWAY, { fps: going ? 2 : undefined });
}

function overTheBridge(s: Stage): void {
  s.stroll(DECK, { y: ROADWAY, from: 10, to: 550, who: ["p1", "p2", "p3", "p4"], every: 13, pace: 7, seed: 5 });
  lamplighter(s);
  // At midnight even the tram stands still.
  if (!s.tram || isFireworks(s.m)) return;
  const gone = (s.tram.s - 8) * 15 - 90;
  if (gone > -90 && gone < 570) s.prop(DECK, s.lit(210) ? "tramlit" : "tramday", s.tram.way > 0 ? gone : 474 - gone, 114, s.tram.way < 0);
}

/** On the water: ducks by day, the fisher's boat at four. */
function river(s: Stage): void {
  const bob = Math.sin(s.t * 0.7) > 0.2 ? 1 : 0;
  s.prop(AIR, "boat", 301, 229 + bob);
  if (s.m.hour > 7 && s.m.hour < 17.3)
    for (let n = 0; n < 3; n++) {
      const x = 262 + n * 17 + 34 * Math.sin(s.t * 0.021 + n * 0.4) + 12 * Math.sin(s.t * 0.05 + n * 2);
      const right = Math.cos(s.t * 0.021 + n * 0.4) * 34 * 0.021 + Math.cos(s.t * 0.05 + n * 2) * 0.6 > 0;
      const { r, f } = s.beat(7, 20 + n);
      s.prop(AIR, r < 0.3 && f < 0.4 ? "duck1" : r > 0.9 ? "duck2" : "duck0", x, 214 + n * 4, right);
    }
  const fisher = s.here("fisher");
  if (fisher?.act !== "row") return;
  const [now, all] = stay(fisher, s.m);
  const he = along([[0, 590], [80, 228], [all - 100, 206], [all, -50]], now);
  const working = now > 80 && now < all - 100;
  const hauls = working && s.beat(20, 9).r < 0.6;
  s.figure(AIR, "fisher", hauls ? "haul" : "row", he.x, 224 + bob, { size: "m", flip: true, fps: working ? 0.8 : 1.6 });
  s.prop(AIR, "skiff", he.x - 32, 212 + bob);
  if (!hauls) s.ray(AIR, he.x - 4, 212 + bob, { angle: 2.2 + 0.35 * Math.sin(s.t * 1.7), length: 19, paint: "peach" });
}

/** The town on the last night of the year: who stands where, and in which order they come. */
const TOWN: readonly { who: string; x: number; y: number; comes: number; does?: string }[] = [
  { who: "p1", x: 160, y: 246, comes: 0.5 },
  { who: "p3", x: 173, y: 247, comes: 0.5 },
  { who: "p4", x: 118, y: 251, comes: 0.62 },
  { who: "tot", x: 131, y: 252, comes: 0.62 },
  { who: "singer1", x: 339, y: 246, comes: 0.55 },
  { who: "singer2", x: 353, y: 247, comes: 0.56 },
  { who: "singer3", x: 346, y: 256, comes: 0.57, does: "cheerup" },
  { who: "lamplighter", x: 385, y: 247, comes: 0.35 },
  { who: "fisher", x: 400, y: 250, comes: 0.2 },
  { who: "sweeper", x: 414, y: 253, comes: 0.7 },
  { who: "p2", x: 446, y: 249, comes: 0.75, does: "point" },
  { who: "skater1", x: 459, y: 251, comes: 0.75, does: "cheerup" },
  { who: "baker", x: 215, y: 249, comes: 0.15 },
  { who: "driver", x: 276, y: 250, comes: 0.2, does: "carrying" },
  { who: "girl", x: 291, y: 252, comes: 0.45, does: "point" },
  { who: "grandpa", x: 235, y: 251, comes: 0, does: "point" },
  { who: "dog", x: 252, y: 251, comes: 0 },
];
/** The first of them is here at this hour; before one in the morning the last has gone. */
const GATHER = 22.42;
const PARTING = 0.35;
const WALK_S = 26;

/** Everybody on the bank with their backs to us, waiting for midnight and then looking up. */
function lookingUp(s: Stage): void {
  const { feet, props } = s.data as { feet: Record<string, [number, number]>; props: Record<string, number[]> };
  const one = (name: string, frame: number, x: number, y: number, left = false) => {
    const [ax, ay] = feet[name + frame];
    s.prop(NEAR, name + frame, Math.round(x) - (left ? props[name + frame][2] - 1 - ax : ax), y - ay, left);
  };
  const open = isFireworks(s.m);
  TOWN.forEach(({ who, x, y, comes, does }, n) => {
    const from = x < 270 ? 40 : 520;
    // The old man and the driver go first: there is a fire to look after.
    const goes = PARTING - WALK_S / 3600 + (["grandpa", "dog", "driver", "baker"].includes(who) ? 0 : 0.08 + comes * 0.6);
    const here = s.m.hour > 12 ? (s.m.hour - GATHER - comes) * 3600 : WALK_S;
    const gone = s.m.hour > 12 ? 0 : (s.m.hour - goes) * 3600;
    if (here < 0 || gone > WALK_S) return;
    if (who !== "tot" && (here < WALK_S || gone > 0)) {
      const f = here < WALK_S ? here / WALK_S : 1 - gone / WALK_S;
      const leaves = gone > 0;
      one(`${who}.walk`, Math.floor(s.t * 2.2 + n) % 6, from + (x - from) * f, y, x < 270 === leaves);
      if (who === "driver") one("kid.walk", Math.floor(s.t * 3) % 6, from + (x - from) * f + (leaves ? -18 : 18), y + 1, leaves);
      return;
    }
    const { r, f } = s.beat(6 + (n % 4), 70 + n);
    const breath = Math.floor(s.t * 0.8 + n * 0.37) % 2;
    const busy = does && does !== "carrying" && open && r < 0.6 && f < 0.7;
    const pose = who === "dog" ? (open && r < 0.4 ? "wag" : "sit") : does === "carrying" || busy ? does : "watch";
    one(`${who}.${pose}`, pose === "cheerup" || pose === "wag" ? Math.floor(s.t * 2.4) % (pose === "wag" ? 2 : 4) : breath, x, y);
    // The child sees everything from the driver's shoulders.
    if (who === "driver") one("kid.ride", open ? Math.floor(s.t * 2.4) % 4 : breath, x, y - 32);
  });
}

/** The engine's rockets (same numbers, so the same places and colours) as broken light on the river. */
const ROCKETS = { left: 190, right: 410, life: 3.2 };
const SPARKS: readonly (readonly [Paint, Paint])[] = [["amber", "cream"], ["red", "peach"], ["aqua", "mist"], ["pinkm", "white"], ["cream", "coral"], ["aqua", "amber"]];
function skyInTheWater(s: Stage): void {
  const glitter = Math.floor(s.t * 5);
  for (const { n, age } of rocketsAt(s.m)) {
    const a = (age - CLIMB_S) / ROCKETS.life;
    if (a < 0 || a > 1) continue;
    const x = ROCKETS.left + chance(n, 82) * (ROCKETS.right - ROCKETS.left);
    const wide = (20 + 24 * chance(n, 85)) * (1 - (1 - Math.min(1, a * 1.15)) ** 3.2);
    const inks = SPARKS[Math.floor(chance(n, 84) * SPARKS.length)];
    for (let row = 0; row < 19; row++)
      for (let k = 0; k < 5; k++) {
        const at = n * 211 + row * 7 + k;
        if (chance(at, 3, glitter) > 1.05 - a * 0.9) continue;
        const off = (chance(at, 1) - 0.5) * 2 * wide * (0.45 + row / 30);
        const long = 3 + Math.floor(chance(at, 2) * (4 + row / 3));
        s.box(BRIDGE_WATER, x + off + Math.sin(s.t * 0.9 + row) * 1.5, WATER + 2 + row * 2, long, row % 3 ? 1 : 2, a < 0.12 ? "white" : inks[k % 2]);
      }
  }
}

/** Whoever has something to do on our side of the river. */
function bank(s: Stage): void {
  const day = s.m.hour > 7 && s.m.hour < 16.8;
  if (day && s.beat(47, 30).r < 0.7) s.figure(NEAR, "gull", "stand", 372, 228, { size: "m", flip: s.beat(13, 31).r < 0.5 });
  if (s.m.hour > 21.5 || s.m.hour < 5) s.figure(NEAR, "cat", s.beat(31, 32).r < 0.8 ? "curl" : "sit", 122, 238, { size: "m" });
  const fisher = s.here("fisher");
  if (fisher?.act === "mend") s.figure(NEAR, "fisher", "mend", 392, 251, { size: "m", fps: 1.4 });
  const sweeper = s.here("sweeper");
  if (sweeper) {
    const [now, all] = stay(sweeper, s.m);
    const walk = along([[0, 40], [30, 150], [all - 40, 330], [all, 520]], now);
    const busy = now > 30 && now < all - 40;
    const rest = s.beat(26, 33).r < 0.25;
    s.figure(NEAR, "sweeper", busy ? (rest ? "rest" : "sweep") : "walk", walk.x, 252, { size: "m" });
  }
  const [soon, late] = [s.m.hour > 21, s.m.hour < 1.3];
  if ((s.m.month === 12 && s.m.date === 31 && soon) || (s.m.month === 1 && s.m.date === 1 && late)) return lookingUp(s);
  if (s.here("singers")) [134, 154, 173].forEach((x, n) => s.figure(NEAR, `singer${n + 1}`, "sing", x, 251 + (n % 2), { size: "m", shift: n * 0.6 }));
}

export const place: PlaceModule = {
  planes: [{ depth: 0.4, picture: "far" }, { depth: 0.8 }, { depth: 0.8, picture: "bridge" }, { depth: 1 }, { depth: 1.2, picture: "bank" }, { depth: 1.8 }],
  sky: { top: 66, horizon: 140, path: [150, 430, 96], clouds: 300 },
  live(s) {
    s.fireworks(0, { left: ROCKETS.left, right: ROCKETS.right, top: 82, ground: 140 });
    overTheBridge(s);
    const man = whereIs("grandpa", s.m);
    if (man.place === "bridge" || backSoon(s.m)) hollow(s, man);
    else if (man.place !== "quay" || man.act !== "push") s.prop(BRIDGE, "fold", 183, FLOOR - 9);
    if (man.place === "quay" && man.act === "push") onTheLedge(s, man);
    s.water(BRIDGE, WATER, { gap: 2 });
    skyInTheWater(s);
    river(s);
    bank(s);
    s.snow(AIR, { top: 60, bottom: 250 });
    (s.data.lamps as [number, number][]).slice(0, 3).forEach(([x, y], n) => s.lit(220 + n) && s.halo(BRIDGE, { x, y, r: 17, strength: 0.3, tint: [1, 0.82, 0.5] }));
    const [x, y] = s.data.near as [number, number];
    if (s.lit(200)) s.halo(NEAR, { x, y, r: 26, strength: 0.32, tint: [1, 0.82, 0.5] });
    s.specks(6, 9);
  },
};
