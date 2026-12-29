// The soup cart at the foot of the river stairs. By day it stands folded under the snow; at five the cook comes, sweeps the bench
// and lights her lanterns, and until half past one there is steam, a warm lamp and somebody on a stool.

import { chance, whereIs, type Person } from "../town-core";
import type { PlaceModule, Stage } from "../types";

const BANK = 1;
const AIR = 2;
const RIVER = 3;
const QUAY = 4;
const INSIDE = 5;
const CART = 6;
const CLOSE = 7;

const NEAR_POOL = 0;
const POOL = 1;
const WALLS = 2;
const SNOW = 3;

// Hours of her evening, counted on past midnight.
const COMES = 17;
const SWEPT = 17.2;
const FIRST_LANTERN = 17.3;
const LANTERN_STEP = 0.1;
const INDOORS = 18;
const OPEN = 18.5;
const LAST_BOWL = 25.5;
const FOLDS = 25.75;

const LINE = 152;
const GROUND = 246;
const BOARD = 212;
const LANTERNS = [271, 291, 311, 331, 351, 371, 391] as const;
const POT = { x: 287, y: 196 };
const BENCH = { x: 188, y: 227 };
/** Seconds of one of the cook's tasks. */
const TASK_S = 9;
/** Seconds a guest stays, walk included, and seconds of that walk. */
const MEAL_S = 640;
const WALK_S = 13;

interface Art {
  lamps: [x: number, y: number, foot: number][];
  chimneys: [number, number][];
  stairlamp: [number, number];
  /** How far the wide cart pictures move to show the open cart. */
  open: number;
}

const ease = (x: number): number => {
  const f = Math.min(1, Math.max(0, x));
  return f * f * (3 - 2 * f);
};

/** The hour of the day, counted on to 30 after midnight. */
const evening = (s: Stage): number => (s.m.hour < 6 ? s.m.hour + 24 : s.m.hour);

// ---- steam

/** Big soft clouds from the pot: they roll out under the edge of the canvas, catch the lantern light and go up into the dark. */
function steam(s: Stage, strength: number, burst: number): void {
  if (strength <= 0) return;
  const many = 13;
  for (let k = 0; k < many; k++) {
    const at = s.t * 0.062 + k / many;
    const a = at % 1;
    const seed = Math.floor(at) * many + k;
    if (chance(seed, 3) > 0.35 + 0.65 * strength) continue;
    const out = ease(a * 2.1);
    const x = POT.x - 2 - 33 * out + 26 * ease((a - 0.42) * 1.7) + Math.sin(s.t * 0.3 + seed) * 4 * a + (chance(seed, 1) - 0.5) * 12;
    const y = POT.y - 4 - a * (78 + 12 * chance(seed, 2));
    const size = Math.min(3, Math.floor((0.3 + a * 5 + burst * 0.8) * (0.55 + 0.45 * strength)));
    const tone = a < 0.2 ? 0 : a < 0.48 ? 1 : a < 0.74 ? 2 : 3;
    const thin = a > 0.86 || a < 0.03 ? 2 : a > 0.64 || chance(seed, 5) < 0.25 ? 1 : 0;
    const r = [5, 8, 12, 16][size];
    s.prop(CART, `puff${size}${tone}${thin}`, Math.round(x - r * 1.5), Math.round(y - r), chance(seed, 4) < 0.5);
  }
}

/** A thread of warmth over a bowl. */
function wisp(s: Stage, plane: number, x: number, y: number): void {
  for (let k = 0; k < 3; k++) {
    const a = (s.t * 0.35 + k / 3) % 1;
    s.box(plane, x + Math.round(Math.sin(a * 6 + k) * 1.5), y - Math.round(a * 9), 1, 2, a < 0.6 ? "white" : "mist", a > 0.5);
  }
}

// ---- the cook

/** What she does, one task after another, and where she stands for it. */
const TASKS = [
  ["stir", 311], ["stir", 311], ["lift", 311], ["ladle", 313], ["bowl", 345], ["rest", 345], ["wipe", 352], ["wipe", 341], ["stir", 311], ["rest", 330], ["look", 350], ["wipe", 366],
] as const;

/** Returns how freshly the lid was lifted, 1 to 0. */
function cook(s: Stage, guests: number, closing: boolean): number {
  const n = Math.floor(s.t / TASK_S);
  const f = s.t / TASK_S - n;
  const [task, at] = TASKS[n % TASKS.length];
  const before = TASKS[(n + TASKS.length - 1) % TASKS.length][1];
  const x = Math.round(before + (at - before) * ease(f * 5));
  const walking = f < 0.2 && before !== at;
  const slow = Math.floor(s.t * 1.4) % 2;
  let pose = s.beat(4.3, 61).f < 0.05 ? "blink" : "rest";
  if (closing) pose = f > 0.2 ? `wipe${slow}` : "rest";
  else if (walking && task !== "bowl") pose = "rest";
  else if (task === "stir" || task === "ladle") pose = `stir${slow}`;
  else if (task === "lift") pose = f < 0.75 ? "lift" : "rest";
  else if (task === "wipe") pose = f < 0.8 ? `wipe${slow}` : pose;
  else if (task === "bowl" && guests > 0) pose = f < 0.7 ? "bowl" : "look";
  else if (task === "look") pose = "look";
  s.prop(INSIDE, `cook-${pose}`, x - 16, BOARD - 34 + (walking ? Math.floor(s.t * 5) % 2 : 0));
  if (pose !== "lift") s.prop(CART, "lid", POT.x - 15, POT.y - 4);
  return task === "lift" && !closing && !walking ? 1 - f * 0.7 : 0;
}

/** Before the cart is open she is out on the snow with broom and taper; when it is folded she goes home. */
function outside(s: Stage, h: number): void {
  const side = (from: number, to: number, f: number) => s.prop(CART, `cw${Math.floor(s.t * 5) % 4}`, Math.round(from + (to - from) * f) - 7, GROUND - 30, to < from);
  const sec = (h - COMES) * 3600;
  if (h > FOLDS) return side(330, 476, ((h - FOLDS) * 3600) / 20);
  if (sec < 22) side(470, 262, sec / 22);
  else if (h < SWEPT) s.prop(CART, `sweep${s.beat(9, 62).r < 0.8 ? Math.floor(s.t * 1.6) % 2 : 0}`, Math.round(222 + 26 * Math.sin(s.t * 0.05)) - 12, GROUND - 32);
  else if (h < INDOORS) {
    const n = Math.min(6, Math.max(0, Math.floor((h - FIRST_LANTERN) / LANTERN_STEP + 1)));
    const wait = (h - FIRST_LANTERN - (n - 1) * LANTERN_STEP) * 3600;
    const from = n === 0 ? 236 : LANTERNS[n - 1];
    // She stays a moment under the lamp she has just lit, then goes to the next one and trims it.
    const f = Math.min(1, Math.max(0, (wait - 20) / 8));
    if (f > 0 && f < 1) side(from - 4, LANTERNS[n] - 4, f);
    else s.prop(CART, "reach", (f === 0 ? from : LANTERNS[n]) - 14, GROUND - 62);
  }
}

// ---- guests

type Guest = { who: string; came: number; leaves: number };

const STRANGERS = ["p1", "p2", "p3", "p4"] as const;
/** The town's own people who eat here, and their stools. */
const REGULARS: readonly (readonly [who: Person, seat: number])[] = [["driver", 0], ["writer", 1]];

/** Who has the stool now, with the seconds since they came and until they go. */
function guestOn(s: Stage, seat: number, h: number): Guest | null {
  for (const [who, own] of REGULARS) {
    if (own !== seat) continue;
    const post = s.here(who);
    if (post) return { who, came: (s.m.hour - post.from) * 3600, leaves: (post.to - s.m.hour) * 3600 };
    // The stool is kept free for a while before and after.
    for (const minutes of [-6, 6, 12]) if (whereIs(who, { ...s.m, hour: Math.min(23.99, Math.max(0, s.m.hour + minutes / 60)) }).place === "soup") return null;
  }
  const { n, f } = s.beat(MEAL_S, 70 + seat);
  const came = f * MEAL_S;
  const start = h - came / 3600;
  const end = start + MEAL_S / 3600;
  if (start < OPEN || end > LAST_BOWL + 0.1 || chance(n, 71, seat) > (h < 24 ? 0.72 : 0.42)) return null;
  // Two alike never sit side by side.
  return { who: STRANGERS[(n + seat + Math.floor(chance(s.m.day, 72) * 4)) % 4], came, leaves: MEAL_S - came };
}

/** The three stools. In heavy snow they are pulled close together under the canvas. */
function stools(s: Stage, h: number, open: boolean): number {
  let seated = 0;
  const gap = 33 - 13 * ease((s.weather.snow - 0.45) * 3);
  for (let seat = 0; seat < 3; seat++) {
    const x = Math.round(341 + (seat - 1) * gap);
    s.prop(CART, "stool", x - 8, GROUND - 9);
    const guest = open ? guestOn(s, seat, h) : null;
    if (!guest) continue;
    const { who, came, leaves } = guest;
    const steps = Math.min(came, leaves);
    if (steps < WALK_S) {
      const away = 1 - steps / WALK_S;
      s.figure(CART, who, "walk", x - away * (x - 70), GROUND + 1, { size: "m", flip: leaves < came });
      continue;
    }
    seated++;
    const { f, r } = s.beat(6.5, 80 + seat);
    const pose = r > 0.82 ? 0 : f < 0.22 ? 1 : f < 0.36 ? 2 : f < 0.58 ? 1 : 0;
    s.prop(CART, `back-${who}${pose}`, x - 11, GROUND - 34);
    s.prop(CART, "bowl", x + 9, BOARD - 4);
    wisp(s, CART, x + 13, BOARD - 6);
  }
  return seated;
}

/** The old man eats on the bench, where the dog can sit beside him; its bowl stands on the ground. */
function bench(s: Stage): void {
  const man = s.here("grandpa");
  if (!man) return;
  const steps = Math.min((s.m.hour - man.from) * 3600, (man.to - s.m.hour) * 3600);
  const leaving = man.to - s.m.hour < s.m.hour - man.from;
  if (steps < WALK_S) {
    const x = 226 - (1 - steps / WALK_S) * 156;
    s.figure(CART, "grandpa", "walk", x, GROUND, { size: "m", flip: leaving });
    s.figure(CART, "dog", "walk", x - (leaving ? -24 : 24), GROUND + 2, { size: "m", flip: leaving });
    return;
  }
  const { f, r } = s.beat(11, 90);
  const drinks = r < 0.7 && f < 0.6;
  s.figure(CART, "grandpa", drinks ? "drink" : "sit", 230, GROUND, { size: "m" });
  if (!drinks) s.prop(CART, "bowl", 233, 226);
  wisp(s, CART, 238, drinks ? 219 : 225);
  s.prop(CART, "dogbowl", 214, GROUND - 1);
  const mood = s.beat(17, 91);
  s.figure(CART, "dog", mood.r < 0.4 ? "wag" : mood.r < 0.75 ? "sit" : "lie", 200, GROUND + 2, { size: "m" });
}

// ---- the river, the quay and the day

/** Row of the bridge's roadway, which runs away from us. */
const deckAt = (x: number): number => 105 + (x - 60) * 0.165;

function river(s: Stage, art: Art, h: number): void {
  s.water(BANK, LINE, { gap: 3 });
  // The lamps of the bridge run down into the water.
  if (s.lit(200)) {
    art.lamps.forEach(([x, , foot], n) => {
      for (let k = 0; k < 7; k++) {
        const w = 1 + ((k * 3 + n + Math.floor(s.t * 0.9)) % 3);
        s.box(AIR, x - 1 + Math.round(Math.sin(k * 1.9 + s.t * 0.8 + n) * (0.6 + k * 0.25)), foot + 3 + k * 3, w, 1, k % 3 ? "amber" : "cream");
      }
    });
    for (const n of [1, 3]) s.halo(RIVER, { x: art.lamps[n][0], y: art.lamps[n][1], r: 9, strength: 0.2, tint: [1, 0.86, 0.55] });
  }
  // The tram goes over it, small and slow.
  if (s.tram && s.tram.s > 20 && s.tram.s < 54) {
    const way = (s.tram.s - 20) * 8;
    const x = Math.round(s.tram.way > 0 ? way - 20 : 252 - way);
    s.prop(RIVER, "tramlet", x, Math.round(deckAt(x + 9)) - 6, s.tram.way < 0);
  }
  if (h < 10 || (h > 17.5 && h < 23)) art.chimneys.forEach(([x, y], n) => s.smoke(RIVER, x, y, { inks: ["mist", "haze"], strength: n ? 0.9 : 0.6, pace: 0.07 }));
  if (h > 9 && h < 16) s.prop(RIVER, `washing${Math.floor(s.t * 0.8 + 0.6 * Math.sin(s.t * 0.3)) % 2}`, 141, 158);
}

function birds(s: Stage): void {
  if (s.dark > 0.3) return;
  for (let n = 0; n < 3; n++) {
    const { f, r } = s.beat(5 + n * 1.7, 100 + n);
    const here = s.beat(47 + n * 11, 110 + n).r < 0.8;
    if (here) s.prop(QUAY, r < 0.45 && f < 0.5 && Math.floor(s.t * 4) % 2 ? "sparrow1" : "sparrow0", BENCH.x + 10 + n * 19 + Math.floor(r * 3) * 2, BENCH.y - 5 - (f < 0.04 ? 2 : 0), n === 1);
  }
  const { f, r } = s.beat(38, 120);
  if (r < 0.7) s.figure(AIR, "gull", "fly", r < 0.35 ? 60 + f * 440 : 500 - f * 440, 142 + 10 * Math.sin(f * 7 + r * 9), { size: "s", flip: r >= 0.35 });
  s.figure(RIVER, "gull", "stand", 168, 176, { size: "s" });
}

export const place: PlaceModule = {
  planes: [{ depth: 0.4, picture: "bank" }, { depth: 0.5 }, { depth: 0.62, picture: "river" }, { depth: 1, picture: "quay" }, { depth: 1, picture: "inside" }, { depth: 1, picture: "cart" }, { depth: 1.7 }],
  sky: { top: 60, horizon: 146, path: [120, 400, 88], clouds: 330 },
  live(s) {
    const art = s.data as unknown as Art;
    const h = evening(s);
    const unfolded = h >= SWEPT && h < FOLDS;
    const burning = LANTERNS.map((_, n) => h >= FIRST_LANTERN + n * LANTERN_STEP && h < LAST_BOWL + 0.03 + (6 - n) * 0.03);
    const many = burning.filter(Boolean).length;
    s.local(NEAR_POOL, many > 1);
    s.local(POOL, many > 4 || (h > 24 && many > 1));
    s.local(WALLS, s.dark > 0.55);
    s.local(SNOW, s.dark > 0.75);
    for (const plane of [INSIDE, CART]) s.scroll(plane, unfolded ? art.open : 0);

    s.scroll(QUAY, many > 1 ? art.open : 0);

    s.fireworks(0, { left: 130, right: 400, top: 78, ground: 146 });
    river(s, art, h);
    s.snow(AIR, { share: 0.8, big: 0, top: 60, bottom: 200 });
    if (h < COMES + 0.12 || h > 28) s.prop(QUAY, "bench-snow", BENCH.x, BENCH.y - 1, false, s.dark > 0.75 ? 1 : 0);
    birds(s);

    if ((h >= COMES && h < INDOORS) || (h > FOLDS && h < FOLDS + 20 / 3600)) outside(s, h);
    let burst = 0;
    if (unfolded) {
      const seated = stools(s, h, h >= OPEN && h < LAST_BOWL + 0.1);
      if (h >= INDOORS) burst = cook(s, seated, h > LAST_BOWL);
      else s.prop(CART, "lid", POT.x - 15, POT.y - 4);
      burning.forEach((on, n) => s.prop(CART, `lantern${n % 2}${on ? 1 : 0}`, LANTERNS[n] - 5 + (s.beat(7, 130 + n).r < 0.4 ? Math.round(Math.sin(s.t * 1.1 + n) * 0.7) : 0), 160));
    }
    bench(s);
    // People who only pass, before everything else on the quay.
    s.stroll(CART, { y: 252, from: 40, to: 520, who: STRANGERS, size: "m", every: 38, seed: 43 });
    steam(s, Math.min(1, Math.max(0, (h - INDOORS) * 2.2)) * (h < LAST_BOWL ? 1 : Math.max(0, (FOLDS - h) * 3)), burst);
    const asleep = h > 26;
    if (h > 19) s.figure(CART, "cat", asleep ? "curl" : s.beat(21, 140).r < 0.6 ? "sit" : "back", asleep ? 331 : 405, asleep ? 191 : GROUND + 1, { size: "m", flip: true });

    if (unfolded && h >= INDOORS && h < LAST_BOWL) s.smoke(CART, 378, 111, { size: 3, pace: 0.09, inks: ["mist", "haze"], strength: 0.6 });
    if (many > 0) s.halo(CART, { x: 331, y: 190, r: 40 + many * 9, strength: 0.03 + 0.014 * many, tint: [1, 0.72, 0.36] });
    if (s.lit(220)) s.halo(QUAY, { x: art.stairlamp[0], y: art.stairlamp[1], r: 22, strength: 0.28, tint: [1, 0.84, 0.52] });
    s.snow(CLOSE, { share: 0.4, big: 0.6 });
    s.specks(CLOSE, 8);
  },
};
