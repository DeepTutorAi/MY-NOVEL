// The pond in the park. A hare at dawn, a snowman growing by day, skaters from four to nine, and at night the marks they left in the ice.

import { chance, snowman } from "../town-core";
import type { PlaceModule, Stage } from "../types";
import { guest, settle, visit, type Spot } from "./square";

const FAR = 1;
const ICE = 2;
const BANK = 3;
const EYE = 5;

const LEFT = 40;
const RIGHT = 520;
const PASSERS = ["p1", "p2", "p3", "p4"] as const;
/** Where the snowman stands on the near bank. */
const SNOWMAN = { x: 290, y: 245 };

type Point = [x: number, y: number];
interface Art {
  smoke: Point[];
  ice: number;
  pavilion: Point;
  lantern: Point;
  glass: Point;
  bench: Point;
  /** Middle and half axes of the loops people skate in; the marks in the ice follow them. */
  loops: [cx: number, cy: number, a: number, b: number][];
}

const between = (h: number, from: number, to: number) => (from < to ? h >= from && h < to : h >= from || h < to);

// ---- on the ice

/** Skaters below this row are close enough to be drawn large. */
const NEAR_ICE = 204;

interface Skater {
  who: "skater1" | "skater2";
  loop: number;
  /** Pixels per second; negative the other way round. */
  pace: number;
  /** Hours between which they skate. */
  from: number;
  to: number;
  /** Two hand in hand; one drawing holds them both. */
  pair?: boolean;
}

/** More of them the later it gets; the last ones leave towards ten. */
const SKATERS: readonly Skater[] = [
  { who: "skater1", loop: 2, pace: 14, from: 15.9, to: 19.9 },
  { who: "skater2", loop: 1, pace: -8, from: 16.4, to: 21.2 },
  { who: "skater2", loop: 5, pace: 4, from: 17.1, to: 21.7 },
  { who: "skater1", loop: 0, pace: -10, from: 17.6, to: 20.8 },
  { who: "skater1", loop: 3, pace: -9, from: 18.2, to: 21.9, pair: true },
  { who: "skater2", loop: 0, pace: 12, from: 18.8, to: 21.4 },
  { who: "skater1", loop: 4, pace: -7, from: 19.3, to: 21.6 },
];

function skaters(s: Stage, loops: Art["loops"]): void {
  const h = s.m.hour;
  const seen = SKATERS.flatMap((one, k) => {
    // Nobody keeps to the minute.
    const early = (chance(s.m.day, k, 5) - 0.5) * 0.3;
    const [from, to] = [one.from + early, one.to + early * 0.6];
    if (h < from || h > to) return [];
    const [cx, cy, a, b] = loops[one.loop];
    const at = (t: number): Point => {
      const turn = (t * one.pace) / a + k * 1.9 + 0.5 * Math.sin((t * one.pace) / a / 2);
      return [cx + a * Math.cos(turn), cy + b * Math.sin(turn)];
    };
    const [x, y] = at(s.t);
    const ahead = at(s.t + 0.3)[0];
    // They glide in from beyond the right edge of the ice and leave the same way.
    const inside = Math.min(1, (Math.min(h - from, to - h) * 3600) / 34);
    const ease = inside * inside * (3 - 2 * inside);
    const leaving = to - h < h - from;
    const flip = inside < 1 ? !leaving : ahead < x;
    return [{ one, k, x: RIGHT + 10 + (x - RIGHT - 10) * ease, y: cy + (y - cy) * ease, flip, inside }];
  });
  seen.sort((a, b) => a.y - b.y);
  for (const { one, k, x, y, flip, inside } of seen) {
    const { f, r } = s.beat(9 + k, k + 40);
    const pose = one.pair ? "pair" : one.loop === 5 && inside === 1 && r < 0.5 && f < 0.35 ? "spin" : r > 0.55 ? "glide" : "skate";
    // A dim double under the feet: the ice mirrors them, too.
    const near = y > NEAR_ICE;
    const [wide, coat] = [(near ? 8 : 5) + (one.pair ? 8 : 0), one.who === "skater1" ? "mauve" : "slate"] as const;
    s.box(ICE, x - wide / 2, y + 1, wide, 1, "night");
    for (let q = 0; q < (near ? 4 : 3); q++) s.box(ICE, x - wide / 2 + 1 + (q % 2), y + 3 + q * 3, wide - 2 - q, 1, q ? coat : "indigo");
    s.figure(ICE, one.who, pose, x, y, { flip, shift: k * 0.7, size: near ? "m" : "s" });
  }
}

/** Those who watch from the far bank and those who pass along it. */
function farBank(s: Stage, [px, py]: Point): void {
  s.stroll(FAR, { y: 173, from: 90, to: 470, who: PASSERS, every: 30, seed: 4, shade: 1, pace: 6 });
  if (!between(s.m.hour, 16.4, 21.6)) return;
  for (let k = 0; k < 5; k++) {
    const every = 160 + k * 23;
    const { n, f } = s.beat(every, k + 50);
    if (chance(n, k, 51) > s.crowd * 1.1) continue;
    const goal = [-104, -76, -46, 50, 74][k] + px + chance(n, k, 52) * 12;
    const start = goal < px ? 84 : 476;
    const way = Math.abs(goal - start) / 7;
    const t = f * every;
    const walks = t < way || t > every - way;
    const x = goal + (start - goal) * (t < way ? 1 - t / way : walks ? 1 - (every - t) / way : 0);
    s.figure(FAR, PASSERS[Math.floor(chance(n, k, 53) * 4)], walks ? "walk" : "stand", x, py, { flip: t < way ? goal < start : walks ? start < goal : goal > px, shift: k * 2, shade: 1 });
  }
}

// ---- on the near bank

/** The snowman of the day and the child who builds it, ball by ball. */
function building(s: Stage): void {
  const stage = snowman(s.m);
  const { x, y } = SNOWMAN;
  const kid = s.here("kid");
  const works = kid?.act === "snowman";
  if (stage > 0) s.prop(BANK, `man${stage}`, x - 16, y - 44);
  if (!kid || !works) return;
  const since = (s.m.hour - kid.from) * 3600;
  const left = (kid.to - s.m.hour) * 3600;
  const pace = 13;
  const [near, far] = [x + 32, x + 82];
  const coming = (RIGHT - near) / pace;
  if (since < coming || left < coming) {
    s.figure(BANK, "kid", "run", near + (coming - Math.min(since, left)) * pace, y + 3, { size: "m", flip: since < coming });
    return;
  }
  if (stage === 3) {
    const { r } = s.beat(6, 31);
    s.figure(BANK, "kid", r < 0.4 ? "cheer" : r < 0.7 ? "up" : "stand", near, y + 3, { size: "m", flip: true });
    return;
  }
  // Away to fetch snow, back behind a ball that grows, then a while of patting it into place. Whole rounds fill each stage.
  const third = ((kid.to - 0.3 - kid.from) * 3600) / 3.999;
  const start = Math.max(coming, stage * third);
  const long = (stage + 1) * third - start;
  const every = long / Math.max(1, Math.round(long / 36));
  const at = (since - start) % every;
  const out = (far - near) / pace;
  const back = (far - near) / 4.2;
  const ball = (size: number, px: number) => s.prop(BANK, `ball${size}`, px - 25, y - 12);
  if (at < out) s.figure(BANK, "kid", "walk", near + at * pace, y + 3, { size: "m" });
  else if (at < out + back) {
    const g = (at - out) / back;
    const px = far - (far - near) * g;
    s.box(BANK, px, y + 3, far - px, 1, "haze");
    ball(Math.min(3, Math.floor(g * 4)), px);
    s.figure(BANK, "kid", "roll", px, y + 3, { size: "m", flip: true, fps: 3 });
  } else {
    // The heap of snow beside the snowman gets smaller while he pats it on.
    const rest = 3 - Math.floor(((at - out - back) / (every - out - back)) * 4.4);
    if (rest >= 0) ball(rest, near);
    s.figure(BANK, "kid", s.beat(5, 32).r < 0.6 ? "stand" : "up", near, y + 3, { size: "m", flip: true });
  }
}

/** The old man rests on the bench with pigeons at his feet, or gathers fallen branches for his fire. */
function oldMan(s: Stage, [bx, by]: Point): void {
  const post = s.here("grandpa");
  if (!post) return;
  const works = post.act === "work";
  const y = works ? 246 : by + 17;
  const pace = 13;
  const cart = 382;
  /** Where he arrives: at the handle of the cart, or before the bench. */
  const door = works ? cart + 62 : bx + 24;
  const edge = works ? RIGHT + 66 : LEFT;
  const way = Math.abs(door - edge) / pace;
  const since = (s.m.hour - post.from) * 3600 - way;
  const left = (post.to - s.m.hour) * 3600 - way;
  const stay = (s.m.hour - post.from) / (post.to - post.from);
  const off = Math.max(0, -Math.min(since, left)) * pace * Math.sign(edge - door);
  const branches = 470;
  if (works) {
    const load = Math.floor(stay * 6);
    for (let k = 0; k < load; k++) s.prop(BANK, "wood", cart + off + 2 + (k % 2) * 17, y - 30 - (k >> 1) * 3);
    s.prop(BANK, "cart", cart + off, y - 28);
    for (let k = 0; k < 6 - load; k++) s.prop(BANK, "branch", branches + (k % 3) * 9, y - 6 - (k >> 1) * 3, k % 2 === 0);
  }
  if (off !== 0) {
    const comes = since < left;
    const flip = comes === edge > door;
    s.figure(BANK, "grandpa", works && comes ? "push" : "walk", door + off, y, { size: "m", flip });
    s.figure(BANK, "dog", "walk", door + off + (edge > door ? 34 : -34), y + 3, { size: "m", flip });
    return;
  }
  let man: Spot;
  let dog: Spot;
  if (works) {
    const walk = (branches - 4 - door) / pace;
    const at = s.beat(44, 22).f * 44;
    if (at < walk) man = { x: door + at * pace, y: y + 2, pose: "walk" };
    else if (at < walk + 5) man = { x: branches - 4, y: y + 2, pose: "pat" };
    else if (at < walk * 2 + 5) man = { x: branches - 4 - (at - walk - 5) * pace, y: y + 2, pose: "carry", flip: true };
    else man = { x: door, y: y + 2, pose: "stand", flip: at < 30 };
    const { r } = s.beat(19, 23);
    dog = { x: cart + 26, y: y + 5, pose: r < 0.5 ? "lie" : r < 0.8 ? "sit" : "look" };
  } else {
    const { r } = s.beat(15, 21);
    man = { x: bx + 24, y: by + 2, pose: post.act === "guitar" ? "guitar" : r < 0.3 ? "drink" : r < 0.45 ? "warm" : "sit" };
    dog = { x: bx + 4, y: by + 3, pose: r > 0.8 ? "wag" : r > 0.45 ? "sit" : "lie" };
  }
  man = settle(man, since, left, [door, y]);
  dog = settle(dog, since, left, [door + (edge > door ? 34 : -34), y + 3]);
  s.figure(BANK, "grandpa", man.pose, man.x, man.y, { size: "m", flip: man.flip });
  s.figure(BANK, "dog", dog.pose, dog.x, dog.y, { size: "m", flip: dog.flip });
}

function townsfolk(s: Stage): void {
  const girl = s.here("girl");
  if (girl) {
    const snows = s.weather.snow > 0.35;
    visit(s, "girl", girl, { plane: BANK, y: 246, stops: [252, 338, 380, 424], edge: RIGHT, every: 64, seed: 44, size: "m", walk: snows ? "umbrella" : "walk", rest: () => (snows ? "wait" : "stand") });
  }
  const baker = s.here("baker");
  if (baker) visit(s, "baker", baker, { plane: BANK, y: 247, stops: [250, 334, 372, 418], edge: RIGHT, every: 58, seed: 42, size: "m" });
}

function lamplighter(s: Stage, [lx, ly]: Point): void {
  const at = s.lampRound();
  if (at === null) return;
  // One lamp only: he comes along the landing, lifts his pole, stays for a moment and goes back.
  const pace = 13;
  const goal = lx - 12;
  const seconds = at * 72;
  const x = seconds < 0 ? Math.min(goal, goal + (seconds + 6) * pace) : goal - Math.max(0, seconds - 14) * pace;
  if (x < LEFT) return;
  s.figure(BANK, "lamplighter", x === goal ? "light" : "walk", x, ly + 5, { size: "m", flip: seconds > 14 });
}

function singers(s: Stage, [px, py]: Point): void {
  if (!s.here("singers")) return;
  for (let k = 0; k < 3; k++) s.figure(FAR, `singer${k + 1}`, "sing", px - 14 + k * 12, py - 4, { shift: k * 0.4 });
}

function animals(s: Stage): void {
  const h = s.m.hour;
  const rests = s.here("grandpa")?.act === "rest";
  if (between(h, 7.6, 16)) {
    for (let k = 0; k < (rests ? 6 : 3); k++) {
      const every = 21 + k * 6;
      const { n, f } = s.beat(every, k + 80);
      const spot = (i: number): Point => [(rests ? 212 : 196) + chance(i, k, 81) * 46, 221 + k * 1.2];
      const [a, b] = [spot(n - 1), spot(n)];
      const hop = Math.min(1, (f * every) / 1.6);
      const flip = hop < 1 ? b[0] < a[0] : chance(n, k, 83) < 0.6;
      s.figure(BANK, "pigeon", hop < 1 ? "fly" : chance(n, k, 82) < 0.7 ? "peck" : "stand", a[0] + (b[0] - a[0]) * hop, b[1] - Math.sin(hop * Math.PI) * 14, { flip, shift: k * 1.7, size: "m" });
    }
  }
  if (between(h, 4.9, 6.9)) {
    // Bounds of a hare, with long halts to listen.
    const every = 75;
    const { n, f } = s.beat(every, 70);
    const legs = [0, 0.3, 0.3, 0.62, 0.62, 1];
    const times = [0, 5, 22, 28, 52, 58];
    const t = f * every;
    if (t < 58) {
      const leg = times.findIndex((_, i) => t < times[i + 1]);
      const g = (t - times[leg]) / (times[leg + 1] - times[leg]);
      const way = legs[leg] + (legs[leg + 1] - legs[leg]) * g;
      const flip = n % 2 === 0;
      const runs = leg % 2 === 0;
      const bound = (t * 2.2) % 1;
      const x = flip ? 508 - way * 260 : 248 + way * 260;
      s.prop(BANK, runs ? (bound < 0.5 ? "hare1" : "hare2") : "hare0", x, 232 - (runs ? Math.sin(bound * Math.PI) * 4 : 0), flip);
    }
  }
  const cat = guest(h, 22.6, 4.7, SNOWMAN.x - 25, LEFT, 14);
  const { r, f } = s.beat(70, 90);
  if (cat) s.figure(BANK, "cat", cat.walks ? "walk" : r > 0.8 && f < 0.05 ? "stretch" : "sit", cat.x, SNOWMAN.y + 2, { size: "m", flip: cat.walks && cat.flip });
}

export const place: PlaceModule = {
  planes: [{ depth: 0.55, picture: "far" }, { depth: 0.75, picture: "ice" }, { depth: 1, picture: "bank" }, { depth: 1.6, picture: "near" }, { depth: 1.9 }],
  sky: { top: 60, horizon: 140, path: [150, 430, 82], clouds: 330 },
  live(s) {
    const art = s.data as unknown as Art;
    const h = s.m.hour;
    s.fireworks(0, { left: 150, right: 430, top: 84, ground: 150 });

    s.local(0, between(h, 16.3, 22.3));
    // The marks of the blades come one group after another and stay until the morning frost has covered them.
    for (let n = 0; n < 4; n++) s.local(1 + n, h > 16.8 + n * 0.9 || h < 7.6 + n * 0.5);

    for (const [x, y] of art.smoke) s.smoke(FAR, x, y, { size: 3, inks: ["mist", "haze"], strength: 0.5 + 0.5 * s.crowd });
    farBank(s, art.pavilion);
    singers(s, art.pavilion);
    s.snow(FAR, { share: 0.4, big: 0, bottom: 172 });
    s.water(FAR, art.ice, { gap: 0, ice: true });
    skaters(s, art.loops);
    s.snow(ICE, { share: 0.6 });

    oldMan(s, art.bench);
    lamplighter(s, art.lantern);
    building(s);
    townsfolk(s);
    animals(s);
    s.stroll(BANK, { y: 250, from: LEFT, to: RIGHT, who: PASSERS, size: "m", every: 60, seed: 8, busy: s.crowd * 0.7 });
    s.snow(BANK, { share: 0.5, big: 0.5 });

    const [px, py] = art.pavilion;
    if (s.lit(211)) {
      s.halo(FAR, { x: px, y: py - 28, r: 34, strength: 0.24, tint: [1, 0.76, 0.42] });
      s.halo(ICE, { x: px, y: art.ice + 24, r: 28, strength: 0.1, tint: [1, 0.72, 0.4] });
    }
    if (s.lit(220)) s.halo(BANK, { x: art.glass[0], y: art.glass[1], r: 22, strength: 0.32, tint: [1, 0.8, 0.48] });
    s.specks(EYE, 8);
  },
};
