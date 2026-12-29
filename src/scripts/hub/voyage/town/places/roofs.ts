// Over the roofs. Nobody is up here but a cat, the pigeons it chases off, washing by day and now and then a chimney sweep; far
// off, under the first arch of the bridge, burns the old man's fire.

import { chance, whereIs } from "../town-core";
import type { Paint } from "../paints";
import type { PlaceModule, Stage } from "../types";

const FAR = 1;
const AIR = 2;
const NEAR = 3;

const ease = (x: number): number => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

// ---- across the water

const COATS: readonly Paint[] = ["red", "teal", "coral", "amber", "ink"];

/** People on the bridge, three pixels high, and on the last night of the year a crowd that waits for the rockets. */
function overThere(s: Stage, deck: number): void {
  const road = (x: number) => deck + Math.floor(((x - 268) / 110) ** 2 * 3);
  const person = (x: number, ground: number, n: number) => {
    s.box(FAR, x, ground - 3, 1, 3, COATS[n % COATS.length]);
    s.box(FAR, x, ground - 4, 1, 1, "peach");
  };
  for (let n = 0; n < 6; n++) {
    const { f, r, n: turn } = s.beat(80 + n * 11, 30 + n);
    if (r < s.crowd) person(Math.round(turn % 2 ? 150 + f * 222 : 372 - f * 222), road(150 + (turn % 2 ? f : 1 - f) * 222), n);
  }
  const { month, date, hour } = s.m;
  if (!((month === 12 && date === 31 && hour > 22.6) || (month === 1 && date === 1 && hour < 0.45))) return;
  const come = month === 1 ? 1 : ease((hour - 22.6) / 1.1);
  for (let n = 0; n < 26; n++) {
    if (chance(n, 71) > come) continue;
    const bank = n < 9;
    const x = bank ? 183 + n * 3 : 172 + (n - 9) * 11 + Math.round(chance(n, 72) * 5);
    const hop = s.beat(0.6, n).r > 0.9 ? 1 : 0;
    const ground = (bank ? 169 : road(x)) - hop;
    person(x, ground, n);
    // A sparkler here and there.
    if (n % 3 === 0) s.box(FAR, x + 1, ground - 5, 1, 1, s.beat(0.3, n).r > 0.4 ? "cream" : "amber");
  }
}

/** The old man's corner under the arch, as large as a thumbnail. */
function farFire(s: Stage, x: number, y: number): void {
  const man = whereIs("grandpa", s.m);
  if (man.place !== "bridge") return;
  const f = Math.floor(s.t * 8);
  const high = s.beat(0.4, 5).r;
  if (man.act === "sleep") {
    s.box(FAR, x + 4, y, 6, 1, "teal");
    s.box(FAR, x + 3, y, 1, 1, "red");
  } else {
    s.box(FAR, x + 5, y - 3, 2, 4, "teal");
    s.box(FAR, x + 5, y - 4, 2, 1, "red");
    s.box(FAR, x + 8, y, 2, 1, "coral");
    if (whereIs("driver", s.m).place === "bridge") s.box(FAR, x - 5, y - 3, 2, 4, "indigo");
  }
  s.box(FAR, x, y - 1, 3, 2, "coral");
  s.box(FAR, x + (f % 2), y - 2 - (high > 0.6 ? 1 : 0), 2, 2, "amber");
  s.box(FAR, x + 1, y - 1, 1, 1, "cream");
  s.halo(FAR, { x: x + 1, y: y - 2, r: 9, strength: 0.28 + 0.16 * high, tint: [1, 0.5, 0.2] });
}

// ---- the roof before us

type Rest = "sit" | "curl" | "away";
/** Out of sight along the ridge, to the left. */
const AWAY = 40;
const CAT_PACE = 13;

/** The cat's day: from which hour it wants to be where. It walks there along the ridge. */
function catPlan(day: number): readonly (readonly [hour: number, x: number, rest: Rest])[] {
  const late = (n: number) => chance(day, 90 + n) * 0.4;
  const faithful = chance(day - 1, 89) < 0.5;
  return [
    [-1, 197, "sit"],
    [faithful ? 3 + late(0) : 0.2 + late(0), AWAY, "away"],
    [11.1 + late(1), 161, "curl"],
    [14.2 + late(2), AWAY, "away"],
    [16.8, 326, "sit"],
    [17.2, 214, "sit"],
    [17.55, 256, "sit"],
    [18.1, 197, "sit"],
  ];
}

function cat(s: Stage): void {
  const plan = catPlan(s.m.day);
  let at = 1;
  while (at + 1 < plan.length && plan[at + 1][0] <= s.m.hour) at++;
  if (plan[at][0] > s.m.hour) at--;
  const [since, goal, rest] = plan[at];
  const from = at > 0 ? plan[at - 1][1] : goal;
  const gone = (s.m.hour - since) * 3600 * CAT_PACE;
  const way = Math.sign(goal - from);
  const walking = gone < Math.abs(goal - from);
  const x = Math.round(walking ? from + way * gone : goal);
  const ground = (s.data.walk as number[])[x];
  if (walking) return s.prop(NEAR, `walk${Math.floor(s.t * 7) % 6}`, x - 11, ground - 15, way < 0);
  if (rest === "away") return;
  if (rest === "curl") return s.prop(NEAR, `curl${(s.t % 4) / 4 < 0.45 ? 0 : 1}`, x - 9, ground - 2);
  // It sits with its back to us and watches the fire; a tail that never quite rests, an ear, a look over the shoulder.
  const { r, f } = s.beat(4.5, 9);
  const tail = [0, 1, 0, 2][Math.floor(s.t * 3) % 4];
  const look = r < 0.35 && f < 0.7 ? `cat${tail}` : r < 0.6 && f < 0.6 ? (tail === 2 ? "cat4" : "cat3") : r > 0.85 && f < 0.07 ? "cat5" : "cat0";
  s.prop(NEAR, look, x - 7, ground - 14);
}

/** Pigeons on the ridge while the cat is somewhere else; they are up and away as soon as it sets out. */
function pigeons(s: Stage): void {
  const plan = catPlan(s.m.day);
  const stays = [[7.1, plan[2][0]], [plan[3][0] + 0.25, plan[4][0]]] as const;
  const seats = [208, 216, 287, 331, 340];
  for (const [from, to] of stays) {
    const come = (s.m.hour - from) * 3600;
    const leave = (s.m.hour - to) * 3600 - 3;
    seats.forEach((seat, n) => {
      const far = 1 - ease((come - n * 1.3) / 5) + ease((leave - n * 0.4) / 4.5);
      if (far >= 1) return;
      const { r, f, n: turn } = s.beat(9, 40 + n);
      const spot = (k: number) => seat + Math.round((chance(k, n, 6) - 0.5) * 7);
      const x = spot(turn - 1) + (spot(turn) - spot(turn - 1)) * ease(f / 0.12);
      const ground = (s.data.walk as number[])[Math.round(x)];
      if (far > 0) s.figure(NEAR, "pigeon", "fly", x + far * (130 + n * 22), ground - Math.sqrt(far) * (90 + n * 9), { size: "m", flip: leave < 0, shift: n * 0.2 });
      else s.figure(NEAR, "pigeon", f > 0.25 && r < 0.5 ? "peck" : "stand", x, ground + 1, { size: "m", flip: chance(turn, n, 7) < 0.5, shift: n });
    });
  }
}

/** Each piece is hung out and taken in at its own time. */
const WASHING = [
  ["socks", 173, 9.15, 15.5],
  ["jumper", 187, 9.2, 15.9],
  ["sheet", 206, 9.3, 15.95],
  ["johns", 231, 9.35, 16.05],
  ["socks", 247, 9.45, 15.6],
] as const;

function washing(s: Stage): void {
  if (s.m.hour < 9.05 || s.m.hour > 16.2) return;
  const line = (x: number) => Math.round(185 + 24 * ((x - 148) / 160) * (1 - (x - 148) / 160));
  for (let x = 148; x < 308; x += 4) s.box(NEAR, x, line(x + 2), 4, 1, "ink");
  for (const [name, x, from, to] of WASHING) {
    if (s.m.hour < from || s.m.hour > to) continue;
    const wind = Math.sin(s.t * 0.9 - x * 0.03) * 0.8 + Math.sin(s.t * 0.37 + x) * 0.7;
    s.prop(NEAR, `${name}${Math.max(0, Math.min(2, Math.round(wind + 0.7)))}`, x, line(x + 6));
  }
}

const sweeping = (s: Stage): number | null => {
  const from = 9.7 + chance(s.m.day, 97) * 0.4;
  const inside = Math.min(s.m.hour - from, from + 0.95 - s.m.hour) * 3600;
  return chance(s.m.day, 96) < 0.6 && inside > 0 ? inside : null;
};

/** On some mornings the sweep comes up behind the chimney and works his brush in the cold pot. */
function sweep(s: Stage, inside: number): void {
  const down = Math.round(64 * (1 - ease(inside / 9)));
  for (const x of [0, 7]) s.ray(AIR, 171 + x, 216 + down, { angle: Math.PI * 1.5 - 0.3, length: 62, from: 2, paint: "mauve" });
  for (let k = 0; k < 9; k++) s.box(AIR, 170 - k * 2 + 0.5, 211 + down - k * 6.4, 8, 1, "mauve");
  const work = down === 0 ? Math.sin(s.t * 1.5) * (s.beat(13, 50).r < 0.75 ? 1 : 0.1) : 0;
  const top = Math.round(133 + work * 7 + down);
  s.box(AIR, 139, top, 1, 22, "ink");
  s.prop(AIR, "brush", 135, top - 3);
  const hand = top + 14;
  const [dx, dy] = [140 - 156, hand - (167 + down)];
  s.ray(AIR, 156, 167 + down, { angle: Math.atan2(dy, dx), length: Math.hypot(dx, dy), from: 3, to: 2, paint: "ink" });
  s.box(AIR, 139, hand - 1, 2, 2, "peach");
  s.prop(AIR, "sweep", 152, 157 + down);
}

/** Now and then the snow on the little gable lets go. */
function slide(s: Stage): void {
  const { f, r } = s.beat(85, 5);
  if (r > 0.6) return;
  const side = r < 0.25 ? -1 : 1;
  for (let k = 0; k < 10; k++) {
    const at = f * 85 - (9 - k) * 0.09;
    if (at < 0 || at > 3.2) continue;
    const start = 2 + k * 1.8;
    const along = Math.min(22, start + 9 * at * at);
    const air = Math.max(0, at - Math.sqrt((22 - start) / 9));
    s.box(NEAR, 256 + side * (along + air * 7) - 1, 205 + along * 0.8 + 70 * air * air, 3 + (k % 3), 2 + (k % 2), air > 0 ? "white" : "haze");
  }
}

/** Somebody small comes to the attic window, looks out and goes again. */
function attic(s: Stage): void {
  const { f, r } = s.beat(46, 12);
  if (!s.lit(183) || r > 0.6 || f > 0.4) return;
  const x = 241 + Math.round(8 * Math.min(ease(f / 0.08), ease((0.4 - f) / 0.08)));
  const part = (left: number, y: number, w: number, h: number) => {
    const from = Math.max(243, left);
    const to = Math.min(255, left + w);
    if (to > from) s.box(NEAR, from, y, to - from, h, "mauve");
  };
  part(x - 2, 232, 5, 1);
  part(x - 3, 233, 7, 5);
  part(x - 2, 238, 5, 1);
  part(x - 4, 239, 9, 3);
  s.box(NEAR, 243, 237, 12, 1, "mauve");
}

export const place: PlaceModule = {
  planes: [{ depth: 0.4, picture: "far" }, { depth: 0.7 }, { depth: 1, picture: "near" }, { depth: 1.9 }],
  sky: { top: 64, horizon: 140, path: [120, 440, 82], clouds: 214 },
  live(s) {
    const { smoke, pots, fire, deck } = s.data as { smoke: [number, number][]; pots: [number, number][]; fire: [number, number]; deck: number };
    s.fireworks(0, { left: 190, right: 400, top: 84, ground: 146 });
    // The warm walls of the day turn blue in four steps while it gets dark.
    for (let n = 0; n < 4; n++) s.local(n, s.dark > 0.3 + n * 0.17);
    for (const [x, y] of smoke) s.smoke(FAR, x, y, { inks: ["mist", "pinkl"], strength: 0.45 + 0.55 * s.crowd });
    if (s.tram) {
      const x = 150 + (s.tram.s - 8) * 9;
      if (x > 150 && x < 372) s.prop(FAR, "tramlet", s.tram.way > 0 ? x : 522 - x, deck - 5, s.tram.way < 0);
    }
    overThere(s, deck);
    farFire(s, fire[0] + 24, fire[1]);
    s.snow(AIR, { share: 1.1 });

    const at = sweeping(s);
    if (at !== null) sweep(s, at);
    const swept = at === null ? pots : pots.slice(1);
    for (const [x, y] of swept) s.smoke(NEAR, x, y, { size: 9, pace: 0.08, inks: ["pinkl", "mist"], strength: s.lit(183) || s.dark < 0.5 ? 1 : 0.6 });
    washing(s);
    pigeons(s);
    cat(s);
    slide(s);
    attic(s);
    if (s.lit(183)) s.halo(NEAR, { x: 256, y: 240, r: 30, strength: 0.2, tint: [1, 0.8, 0.45] });
    if (s.lit(201)) s.halo(NEAR, { x: 309, y: 147, r: 13, strength: 0.3, tint: [1, 0.9, 0.6] });
    if (s.lit(200)) s.halo(NEAR, { x: 457, y: 171, r: 11, strength: 0.24, tint: [1, 0.8, 0.5] });
    s.specks(4, 9);
  },
};
