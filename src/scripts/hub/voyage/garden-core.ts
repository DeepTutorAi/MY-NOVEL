// The moon garden as numbers (pure): the walk and what the eye sees of it at each place of the page, and where
// everything stands. World units are metres: x right, y up, the reader walks towards -z.

import { createRng } from "../../_shared/scene-runtime";

export type Vec3 = [x: number, y: number, z: number];
export type Rgb = readonly [number, number, number];

/** Pictures of the garden, by the sheet they arrive in; the first sheet is all the first view needs. */
const PLATES = [
  ["tree-a", "pier", "wisteria", "gateleaf", "post", "lantern", "bracket", "moonplant-a", "grass-a", "grass-b", "fern-a", "umbel", "shrub-a"],
  ["tree-b", "moonplant-b", "fern-b", "shrub-b", "rosearch", "hydrangea", "pavilion"],
  ["bough", "cocoon", "drift-shut", "drift-open", "farwood", "hollow"],
] as const;
export type PlateName = (typeof PLATES)[number][number];

export interface Plate {
  /** Sheet, and left, top, right, bottom in it. */
  s: number;
  u: readonly [number, number, number, number];
  /** Size in metres and the share of the height below the soil. */
  w: number;
  h: number;
  ground: number;
  /** Scale of its light; of its own light, 0 when it has none. */
  top: number;
  own: number;
  /** Where its stem stands, as a share of the width from the middle. */
  foot: number;
  /** Blooms of a plant: place in the picture, depth, direction. */
  points: readonly (readonly number[])[];
  hook?: readonly [number, number];
  bough?: readonly (readonly [number, number])[];
}
export type PlateSet = Record<PlateName, Plate>;

/** Checks a manifest entry by entry; a broken one names what is wrong. */
export function readGarden(json: unknown): PlateSet {
  const { encoding, plates } = (json ?? {}) as { encoding?: unknown; plates?: Record<string, Partial<Plate>> };
  if (encoding !== "sqrt" || !plates) throw new Error("garden.json: encoding must be sqrt");
  const numbers = (list: unknown, count: number) => Array.isArray(list) && list.length >= count && list.every(Number.isFinite);
  PLATES.forEach((names, sheet) => {
    for (const name of names) {
      const plate = plates[name];
      const sized = [plate?.w, plate?.h, plate?.top].every((value) => Number.isFinite(value) && (value as number) > 0);
      const rest = [plate?.ground, plate?.own, plate?.foot].every(Number.isFinite);
      if (!plate || plate.s !== sheet || !sized || !rest || !numbers(plate.u, 4) || !plate.points?.every((point) => numbers(point, 2))) {
        throw new Error(`garden.json: ${name} is missing or incomplete`);
      }
    }
  });
  const set = plates as PlateSet;
  if (!numbers(set.post.hook, 2) || !numbers(set.bracket.hook, 2)) throw new Error("garden.json: post and bracket need a hook");
  if (!set.bough.bough || set.bough.bough.length < 2) throw new Error("garden.json: bough needs its line");
  return set;
}

/* ------------------------------------------------------------------ helpers */

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function smooth(a: number, b: number, x: number): number {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}
/** First index whose value is not below `value`; the list rises. */
export function lowerBound(list: ArrayLike<number>, value: number): number {
  let low = 0;
  let high = list.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (list[middle] < value) low = middle + 1;
    else high = middle;
  }
  return low;
}

/* ------------------------------------------------------------------ ground (the same as in night.glsl) */

export const BROOK_Z = -22;
export const pathX = (z: number) => 1.1 * Math.sin(-z * 0.11) - 0.25 * Math.sin(-z * 0.26);

export function groundY(x: number, z: number): number {
  const u = Math.abs(x - pathX(z));
  const side = smooth(0.85, 3.6, u) * (1 - 0.75 * smooth(52, 62, -z));
  const cut = (z - BROOK_Z) / 1.15;
  const deck = 1 - smooth(1.14, 1.34, u);
  return side * (0.3 + 0.05 * Math.sin(x * 1.3 + z * 0.7)) + smooth(4, 12, u) * 0.35 * (1 - smooth(50, 62, -z)) - 0.62 * Math.exp(-(cut ** 4)) * (1 - deck) + deck * Math.max(0, bridgeY(z) - 0.05);
}

/** How far the bridge lifts the reader over the brook. */
const bridgeY = (z: number) => 0.42 * Math.exp(-(((z - BROOK_Z) / 1.9) ** 2));

/* ------------------------------------------------------------------ the walk */

/** Where the reader stands at the top of the page, with each scene window in the middle, and at its end. */
export const WALK = { gate: 0, lantern: -3, bough: -38, meadow: -57 } as const;
const EYE_M = 1.5;

/** The page as far as the walk needs it: CSS px, y from the top of the document. */
export interface PageShape {
  w: number;
  h: number;
  /** How far the page can scroll. */
  range: number;
  column: { x: number; w: number };
  stage: { y: number; h: number };
  mid: { y: number; h: number };
  ground: { y: number; h: number };
  /** Free sky between the title and the note beside it. */
  gap: { left: number; right: number; top: number; bottom: number };
}

/** Scroll positions of the four places, always rising. */
export function stopsOf(page: PageShape): [number, number, number, number] {
  const range = Math.max(1, page.range);
  const stage = clamp(page.stage.y + page.stage.h / 2 - page.h / 2, range * 0.02, range * 0.3);
  const mid = clamp(page.mid.y + page.mid.h / 2 - page.h / 2, stage + range * 0.1, range * 0.92);
  return [0, stage, mid, range];
}

const PLACES = [WALK.gate, WALK.lantern, WALK.bough, WALK.meadow];

export function walkAt(scroll: number, page: PageShape): number {
  const stops = stopsOf(page);
  const s = clamp(scroll, 0, stops[3]);
  const i = s <= stops[1] ? 0 : s <= stops[2] ? 1 : 2;
  return mix(PLACES[i], PLACES[i + 1], (s - stops[i]) / (stops[i + 1] - stops[i]));
}

/** The scroll position that belongs to a place on the path. */
export function scrollAt(z: number, page: PageShape): number {
  const stops = stopsOf(page);
  const at = clamp(z, PLACES[3], 0);
  const i = at >= PLACES[1] ? 0 : at >= PLACES[2] ? 1 : 2;
  return mix(stops[i], stops[i + 1], (at - PLACES[i]) / (PLACES[i + 1] - PLACES[i]));
}

export interface View {
  eye: Vec3;
  /** Focal length, middle and horizon from the top, in window heights; aspect. */
  lens: readonly [focal: number, middle: number, horizon: number, aspect: number];
  /** Middle and radius of the moon in window heights, and how brightly it stands there. */
  moon: { x: number; y: number; r: number; veil: number };
}

/** What the reader sees from `z`. The eye looks up or down so that each place stands in its strip of the page. */
export function viewAt(z: number, page: PageShape): View {
  const { w, h, stage, mid, ground, gap } = page;
  const [, atStage, atMid, end] = stopsOf(page);
  const s = scrollAt(z, page);
  const early = Math.min(s, atStage);
  // The lantern's strip ends a little below the feet of the flowers; later the horizon finds each strip's own height.
  const atGate = stage.y - early - (0.2 + (0.13 * early) / atStage) * stage.h;
  let horizon = mix(atGate, 0.52 * h, smooth(atStage, atStage + 0.7 * h, s));
  horizon = mix(horizon, h / 2 + mid.h / 2, 1 - smooth(0.1 * h, 0.85 * h, Math.abs(s - atMid)));
  const late = smooth(end - 0.75 * h, end, s);
  horizon = mix(horizon, ground.y - end + 0.29 * ground.h, late);

  const free = Math.max(120, gap.right - gap.left);
  let x = gap.left + free * 0.6;
  let y = (gap.top + gap.bottom) / 2 - early * 0.85;
  let r = Math.min(0.33 * free, (gap.bottom - gap.top) * 0.56);
  let veil = 1;
  const inShelf = smooth(atStage, atStage + 0.6 * h, s);
  const nearMid = 1 - smooth(0.1 * h, 0.8 * h, Math.abs(s - atMid));
  x = mix(mix(x, 0.5 * w, inShelf), 0.513 * w, nearMid);
  y = mix(mix(y, 0.2 * h, inShelf), h / 2 + 0.05 * mid.h, nearMid);
  r = mix(mix(r, 0.05 * w, inShelf), 0.034 * w, nearMid);
  veil = mix(1, 0.72, nearMid);
  x = mix(x, 0.52 * w, late);
  y = mix(y, horizon - 90, late);
  r = mix(r, 0.031 * w, late);
  const eyeY = EYE_M + bridgeY(z) + 0.12 * smooth(-50, WALK.meadow, z);
  return {
    eye: [pathX(z) * 0.9, eyeY, z],
    lens: [Math.min(0.651 * w, 1.6 * h) / h, w / 2 / h, horizon / h, w / h],
    moon: { x: x / h, y: y / h, r: r / h, veil },
  };
}

/** Where a place in the garden is on the screen, in window heights from the left and the top; null behind the eye. */
export function screenAt(view: View, at: Vec3): { x: number; y: number; d: number } | null {
  const d = view.eye[2] - at[2];
  if (d < 0.2) return null;
  const [f, cx, horizon] = view.lens;
  return { x: cx + (f * (at[0] - view.eye[0])) / d, y: horizon - (f * (at[1] - view.eye[1])) / d, d };
}

/** The place `d` metres ahead that is seen at a point of the screen (window heights). */
export function placeAt(view: View, x: number, y: number, d: number): Vec3 {
  const [f, cx, horizon] = view.lens;
  return [view.eye[0] + ((x - cx) * d) / f, view.eye[1] + ((horizon - y) * d) / f, view.eye[2] - d];
}

/** How far ahead the soil is under a point of the screen, or null above the horizon. */
export function soilAhead(view: View, y: number): number | null {
  const [f, , horizon] = view.lens;
  return y > horizon + 0.004 ? (view.eye[1] * f) / (y - horizon) : null;
}

/** Direction of the moon in the world. */
export function moonDir(view: View): Vec3 {
  const [f, cx, horizon] = view.lens;
  const v: Vec3 = [(view.moon.x - cx) / f, Math.max(0.1, (horizon - view.moon.y) / f), -1];
  const len = Math.hypot(...v);
  return [v[0] / len, v[1] / len, v[2] / len];
}

/* ------------------------------------------------------------------ what stands where */

/** Floats of one card, five attributes of four (cards.vert.glsl). */
export const STRIDE = 20;
/** Floats of one moonflower, three attributes of four (flower.vert.glsl). */
export const BLOOM_STRIDE = 12;

/** Things that move or change by themselves; each has a row of (x, y, turn, strength). */
export const ACTOR = { stage: 0, pier: 1, walk: 2, far: 3, cocoonA: 4, cocoonB: 5, hung: 6, drift: 9, bough: 21, hand: 22, haze: 23 } as const;
export const ACTORS = 24;
/** The meadow opens in rings around the reader, from the nearest on. */
export const DRIFT_RINGS = 12;

export interface Lamp {
  at: Vec3;
  size: number;
  tone: Rgb;
  power: number;
  /** Lanterns with a cage throw its bars on the ground. */
  cage: boolean;
  actor: number;
  /** Height of the hook it swings from, above the light. */
  drop: number;
}

export interface Bloom {
  at: Vec3;
  /** Story flowers: which story, else -1. */
  story: number;
  /** Which of its plant's blooms it is, from the first to open. */
  rank: number;
  size: number;
}

export interface Garden {
  /** Cards from far to near, and the same by depth of the ones with solid middles from near to far. */
  cards: Float32Array;
  z: Float32Array;
  solid: Float32Array;
  solidDepth: Float32Array;
  blooms: Bloom[];
  /** Per bloom, from far to near: place, size; direction, seed; open, light, sway, 0. */
  bloomData: Float32Array;
  /** Runs of blooms that stand close behind one another, each with the depth of its farthest one. */
  bloomRuns: { z: number; first: number; count: number }[];
  lamps: Lamp[];
  cocoons: Vec3[];
  /** Line of the bough over the path, for lanterns hung from it. */
  bough: { x: number; y: number }[];
  boughZ: number;
  /** Dark soil under plants: x, z, reach, strength, from far to near. */
  darks: { x: number; z: number; reach: number }[];
}

const AMBER: Rgb = [1, 0.5, 0.17];
const VIOLET: Rgb = [0.6, 0.3, 1];
const ICE: Rgb = [0.32, 0.72, 1];
/** The haze stands this far behind the lantern of the stage (WALL in lamps.glsl). */
const HAZE_M = 1.2;
const PIER_K = 0.72;
/** Height of the hook on the pier. */
const LAMP_Y = 1.66;
/** Where the bough crosses the path. */
export const BOUGH_Z = WALK.bough - 3.1;
const STAGE_LAMP: readonly [x: number, z: number] = [-1.62, -8.6];

const SOLID = new Set<string>(["tree-a", "tree-b", "pier", "shrub-a", "shrub-b", "hydrangea", "bough", "rosearch", "pavilion", "farwood", "hollow"]);
const SWAY: Partial<Record<PlateName, number>> = {
  "tree-a": 0.05,
  "tree-b": 0.05,
  "grass-a": 0.03,
  "grass-b": 0.03,
  "fern-a": 0.02,
  "fern-b": 0.02,
  umbel: 0.045,
  "moonplant-a": 0.012,
  "moonplant-b": 0.012,
  "shrub-a": 0.014,
  "shrub-b": 0.014,
  hydrangea: 0.014,
  wisteria: -0.03,
  "drift-shut": 0.012,
  "drift-open": 0.012,
};
/** Share of the moonlight a plant shows, so that grass stays quiet and flowers carry. */
const MOONLIT: Partial<Record<PlateName, number>> = { "grass-a": 0.5, "grass-b": 0.5, "tree-a": 0.46, "tree-b": 0.46, "moonplant-a": 0.6, "moonplant-b": 0.6, umbel: 0.85, "shrub-a": 0.8 };
/** Pictures that are shown softer than they are, in mip levels: far masses and thin leaves would sparkle otherwise. */
const SOFT: Partial<Record<PlateName, number>> = { "tree-a": 1.1, "tree-b": 1.1, farwood: 1.4, "shrub-a": 0.3, "shrub-b": 0.3 };

interface CardOptions {
  /** Height of the foot; the soil when left out. */
  y?: number;
  flip?: boolean;
  /** Share of the height that lies below `y`. */
  hang?: number;
  tint?: Rgb;
  moon?: number;
  lamp?: number;
  own?: number;
  actor?: number;
  soft?: number;
  dark?: number;
}

/** Height of the bough over a place across the path. */
export function boughAt(line: Garden["bough"], x: number): number {
  const i = clamp(lowerBound(line.map((point) => point.x), x), 1, line.length - 1);
  return mix(line[i - 1].y, line[i].y, clamp((x - line[i - 1].x) / (line[i].x - line[i - 1].x), 0, 1));
}

/** Where a lantern waits that the reader has not hung yet; its actor row moves it from here. */
export const HUNG_AT: Vec3 = [0, 2, BOUGH_Z + 0.25];
const HUNG_K = 0.62;
/** Size of the lantern in the reader's hand, and how far its flame is below the grip. */
const HAND_K = 0.4;
export const HAND_DROP = 0.3 * HAND_K;

/** The reader's lantern: its glow and its picture, to be moved with `carryHand`. */
export function handLantern(set: PlateSet): Float32Array {
  const p = set.lantern;
  const reach = 1.1 * HAND_K;
  return new Float32Array([
    ...[0, 0, 0, reach * 2, 0, 0, 1, 1, -2, reach * 2, 0.5, ACTOR.hand, 1, 0, 1, 1, ...AMBER.map((c) => c * 0.42), 0],
    ...[0, 0, 0, p.w * HAND_K, ...p.u, p.s, p.h * HAND_K, 0, ACTOR.hand, p.top, p.own, 1, 1, 1, 0.9, 0.7, 0],
  ]);
}

export function carryHand(rows: Float32Array, grip: Vec3): void {
  rows.set([grip[0], grip[1] - HAND_DROP, grip[2] - 0.02], 0);
  rows.set([grip[0], grip[1] - 0.448 * HAND_K, grip[2]], STRIDE);
}

export function layoutGarden(set: PlateSet, page: PageShape, seed: number, stories: number): Garden {
  const rng = createRng(seed);
  const rows: { z: number; solid: boolean; data: number[] }[] = [];
  const darks: Garden["darks"] = [];
  const lamps: Lamp[] = [];
  const blooms: (Bloom & { facing: Vec3; seed: number; sway: number })[] = [];
  const pick = <T>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  const coin = () => rng() > 0.5;

  const card = (name: PlateName, x: number, z: number, k: number, o: CardOptions = {}) => {
    const p = set[name];
    const flip = o.flip ?? false;
    const [u0, v0, u1, v1] = p.u;
    const y = o.y ?? groundY(x, z) - 0.01;
    const own = p.own * (o.own ?? 1);
    rows.push({
      z,
      solid: SOLID.has(name),
      data: [
        ...[x - p.foot * p.w * k * (flip ? -1 : 1), y, z, p.w * k * (flip ? -1 : 1)],
        ...[u0, v0, u1, v1],
        ...[p.s + (o.soft ?? SOFT[name] ?? 0) / 10, p.h * k, o.hang ?? p.ground, o.actor ?? -1],
        ...[p.top, own, o.moon ?? MOONLIT[name] ?? 1, o.lamp ?? 1],
        ...[...(o.tint ?? [1, 1, 1]), (SWAY[name] ?? 0) * k],
      ],
    });
    if (o.dark) darks.push({ x, z, reach: o.dark * k });
  };
  /** Soft things without a picture: a bank of mist, or the glow around a flame. */
  const mist = (x: number, y: number, z: number, w: number, h: number, strength: number, actor = -1) =>
    rows.push({ z, solid: false, data: [x, y, z, w, 0, 0, 1, 1, -1, h, 0.5, actor, 1, actor < 0 ? 0 : 1, strength, 1, 1, 1, 1, 0] });
  const glow = (at: Vec3, reach: number, tone: Rgb, strength: number, actor: number) =>
    rows.push({ z: at[2] + 0.02, solid: false, data: [...at, reach * 2, 0, 0, 1, 1, -2, reach * 2, 0.5, actor, 1, 0, 1, 1, ...tone.map((c) => c * strength), 0] });

  const lantern = (at: Vec3, k: number, power: number, actor: number) => {
    card("lantern", at[0], at[2], k, { y: at[1] - 0.448 * k, hang: 0, actor, tint: [1, 0.9, 0.7] });
    const flame: Vec3 = [at[0], at[1] - 0.3 * k, at[2] + 0.08];
    lamps.push({ at: flame, size: 0.09, tone: AMBER, power, cage: true, actor, drop: 0.3 * k });
    glow(flame, 0.95 * k, AMBER, 0.42 * Math.sqrt(power), actor);
  };
  const post = (x: number, z: number, power: number, actor: number) => {
    const p = set.post;
    const y = groundY(x, z);
    card("post", x, z, 1, { dark: 0.25 });
    const [hx, hy] = p.hook as readonly [number, number];
    lantern([x + (hx - 0.5) * p.w, y + (hy - p.ground) * p.h, z + 0.02], 1, power, actor);
  };

  /** A plant of moonflowers; the blooms are geometry and open one after the other. */
  const plant = (name: "moonplant-a" | "moonplant-b", from: number, z: number, k: number, size: number, count: number, story = -1) => {
    const p = set[name];
    const flip = coin();
    // A story's plant carries one flower, the highest near its middle, and stands so that this flower is in its place.
    const main = story < 0 ? null : [...p.points].sort((a, b) => b[1] - Math.abs(b[0] - 0.5) - (a[1] - Math.abs(a[0] - 0.5)))[0];
    const x = main ? from - (main[0] - 0.5) * p.w * k * (flip ? -1 : 1) : from;
    const y = groundY(x, z);
    card(name, x, z, k, { y, flip, dark: 0.45 });
    const taken: (readonly number[])[] = [];
    for (const point of main ? [main] : p.points) {
      if (taken.length >= count) break;
      if (taken.some((other) => Math.hypot((point[0] - other[0]) * p.w, (point[1] - other[1]) * p.h) * k < size * 1.95)) continue;
      const rank = taken.push(point) - 1;
      const own = rng();
      blooms.push({
        at: [x + (point[0] - 0.5) * p.w * k * (flip ? -1 : 1), y + (point[1] - p.ground) * p.h * k - 0.035, z + 0.05 + rank * 0.006],
        story,
        rank,
        size: size * (0.92 + 0.2 * rng()),
        facing: [(own - 0.5) * 0.9, 0.42 + 0.5 * rng(), 0.95],
        seed: own,
        sway: (SWAY[name] ?? 0) * k * point[1] ** 2,
      });
    }
  };

  /* the gate */
  const gate = -3.4;
  const gx = pathX(gate);
  for (const side of [-1, 1]) {
    // Low enough that the cap stands in the picture; the moon draws its edge.
    card("pier", gx + side * 2.3, gate, PIER_K, { y: -0.02, flip: side > 0, dark: 0.7, moon: 3.2, soft: 0.5 });
    card("gateleaf", gx + side * 1.66, gate - 0.35, 0.86, { y: -0.02, flip: side > 0, dark: 0.3 });
  }
  // Three heavy masses from above, out of focus: near things frame the picture and leave its middle alone.
  for (const [u, lift, k, flip] of [[-2.3, 3.22, 1, false], [-0.95, 3.5, 0.8, true], [2.62, 3.24, 1, true]] as const) {
    card("wisteria", gx + u, gate + 0.45, k, { y: lift, hang: 1, flip, soft: 1.1, moon: 0.5, lamp: 0.7 });
  }
  const hook = set.bracket.hook as readonly [number, number];
  const lampX = gx + 1.86;
  card("bracket", lampX - (hook[0] - 0.5) * set.bracket.w, gate + 0.21, 1, { y: LAMP_Y - hook[1] * set.bracket.h, hang: 0 });
  lantern([lampX, LAMP_Y, gate + 0.24], 0.95, 0.65, ACTOR.pier);

  /* the lantern and one flower for each story, inside the column of the page */
  post(STAGE_LAMP[0], STAGE_LAMP[1], 1.75, ACTOR.stage);
  const from = viewAt(WALK.lantern, page);
  const rowsOf: readonly (readonly [z: number, share: number, k: number])[] = [[-7.9, 0.1, 1.2], [-7.3, 0.36, 1.06], [-8.1, 0.8, 1.16], [-9.2, 0.955, 1.46]];
  const beds = rowsOf.map(([z, share, k]) => {
    const d = from.eye[2] - z;
    const px = page.column.x + page.column.w * share;
    let x = from.eye[0] + ((px / page.h - from.lens[1]) * d) / from.lens[0];
    // The flowers stand beside the stones, never on them.
    const edge = pathX(z);
    x = share < 0.5 ? Math.min(x, edge - 1.25) : Math.max(x, edge + 1.2 + (share > 0.9 ? 0.72 : 0));
    return { x, z, k };
  });
  for (const [i, bed] of beds.slice(0, Math.max(0, stories)).entries()) plant(i % 2 ? "moonplant-b" : "moonplant-a", bed.x, bed.z, bed.k, 0.16, 1, i);
  const clearOfBeds = (x: number, z: number) => beds.every((bed) => Math.abs(z - bed.z) > 1.4 || Math.abs(x - bed.x) > 0.75);

  // It rises when a moth passes the flame, for its shadow to stand on.
  mist(STAGE_LAMP[0] + 0.6, 0.8, STAGE_LAMP[1] - HAZE_M, 12, 5.4, 0.9, ACTOR.haze);

  /* places on the shelf */
  card("rosearch", pathX(-15), -15, 1, { dark: 0.5 });
  for (const z of [BROOK_Z + 3.2, BROOK_Z - 3.2]) for (const side of [-1, 1]) card("pier", pathX(z) + side * 1.36, z, 0.36, { flip: side > 0, dark: 0.35, moon: 2.4 });
  post(pathX(-26.5) + 1.95, -26.5, 1.5, ACTOR.walk);
  card("pavilion", pathX(-31.5) - 4.3, -31.5, 1, { dark: 1.6, own: 0.42, soft: 0.4 });
  post(pathX(-48.5) + 1.35, -48.5, 1.1, ACTOR.far);

  /* the bough and its two sleepers */
  const bx = pathX(WALK.bough) * 0.9 - 0.05;
  const by = -0.12;
  const bough = set.bough;
  const line = (bough.bough ?? []).map(([u, v]) => ({ x: bx + (u - 0.5) * bough.w, y: by + (v - bough.ground) * bough.h }));
  card("bough", bx, BOUGH_Z, 1, { y: by, actor: ACTOR.bough });
  const cocoons: Vec3[] = [];
  const view = viewAt(WALK.bough, page);
  [0.225, 0.755].forEach((share, i) => {
    const d = view.eye[2] - BOUGH_Z;
    const x = view.eye[0] + (((page.column.x + page.column.w * share) / page.h - view.lens[1]) * d) / view.lens[0];
    const k = 0.9;
    const top = boughAt(line, x) + 0.05;
    const tone = i === 0 ? VIOLET : ICE;
    const actor = i === 0 ? ACTOR.cocoonA : ACTOR.cocoonB;
    card("cocoon", x, BOUGH_Z - 0.03, k, { y: top - 0.845 * k, hang: 0, flip: i === 1, actor, tint: tone, moon: 0.3, lamp: 0.2 });
    const heart: Vec3 = [x, top - 0.55 * k, BOUGH_Z + 0.2];
    cocoons.push(heart);
    lamps.push({ at: heart, size: 0.1, tone, power: 0.72, cage: false, actor, drop: 0.5 });
    glow(heart, 1, tone, 0.2, actor);
  });
  // Lanterns wait in the dark until the reader hangs them.
  for (let i = 0; i < 3; i += 1) lantern(HUNG_AT, HUNG_K, 0.5, ACTOR.hung + i);

  /* the fern hollow */
  for (const [x, z, k] of [[-2.5, -44.6, 1], [2.7, -46.2, 1.1], [-3, -50.4, 1.2]]) card("hollow", pathX(z) + x, z, k, { flip: coin(), dark: 1 });

  /* what grows between the places */
  const edge = -55;
  for (let z = 1.5; z > edge; z -= 0.42) {
    for (const side of [-1, 1]) {
      const near = side * (1.12 + rng() * 0.3);
      if (rng() > 0.1) card(coin() ? "grass-a" : "grass-b", pathX(z) + near + side * 0.55, z + rng() * 0.2, 0.52 + rng() * 0.3, { flip: coin() });
      if (rng() > 0.35) card(coin() ? "grass-a" : "grass-b", pathX(z) + side * (2.6 + rng() * 3.4), z + rng() * 0.2, 0.85 + rng() * 0.5, { flip: coin() });
    }
  }
  const roomy = (x: number, z: number, room: number) =>
    clearOfBeds(x, z) && Math.abs(z - BROOK_Z) > 1.2 && !(z < WALK.bough + 1 && z > BOUGH_Z - 0.6 && Math.abs(x - pathX(z)) < 2.7) && !(z > gate - 0.8 && z < gate + 2 && Math.abs(x - gx) < 4) && room >= 0;
  for (let z = 0.5; z > edge; z -= 1.25) {
    for (const side of [-1, 1]) {
      const roll = rng();
      const x = pathX(z) + side * (1.7 + rng() * 0.9);
      if (roomy(x, z, 0)) {
        if (roll < 0.42) card(coin() ? "fern-a" : "fern-b", x, z, 0.75 + rng() * 0.4, { flip: coin(), dark: 0.45 });
        else if (roll < 0.66 && z > -40) card("umbel", x, z, 0.75 + rng() * 0.35, { flip: coin(), dark: 0.3 });
      }
      if (rng() > 0.5) card("fern-a", pathX(z) + side * (2.9 + rng() * 1.4), z - 0.4, 1 + rng() * 0.4, { flip: coin(), dark: 0.5 });
    }
  }
  for (let z = -0.8; z > edge; z -= 2.1) {
    for (const side of [-1, 1]) {
      const roll = rng();
      const x = pathX(z) + side * (3.5 + rng() * 1.3);
      // The glasshouse has a clearing, or nobody would see it from the path.
      const lamplit = z < -24 && z > -33.6 && side < 0;
      if (roomy(x, z, 0) && !lamplit) card(roll < 0.42 ? "shrub-a" : roll < 0.8 ? "shrub-b" : "hydrangea", x, z, 0.72 + rng() * 0.36, { flip: coin(), dark: 1.1 });
      if (rng() > 0.3 && !lamplit) card("shrub-a", pathX(z) + side * (6.2 + rng() * 2.4), z - 0.7, 1.05 + rng() * 0.45, { flip: coin(), dark: 1.5 });
    }
  }
  const gateView = viewAt(WALK.gate, page);
  /** True when a tree would stand in front of the moon as it is seen from the gate. */
  const hidesMoon = (name: PlateName, x: number, z: number, k: number) => {
    const p = set[name];
    const d = gateView.eye[2] - z;
    const [f, cx, horizon] = gateView.lens;
    const { moon } = gateView;
    const middle = cx + (f * (x - gateView.eye[0])) / d;
    const half = (f * p.w * k * 0.5) / d;
    const top = horizon - (f * (p.h * k - EYE_M)) / d;
    return middle + half > moon.x - moon.r * 1.35 && middle - half < moon.x + moon.r * 1.8 && top < moon.y + moon.r * 1.2;
  };
  const tree = (x: number, z: number, k: number) => {
    const name: PlateName = coin() ? "tree-a" : "tree-b";
    if (z < -5 && hidesMoon(name, x, z, k)) return;
    if (z < -21 && z > -31.5 && x < pathX(z)) return;
    card(name, x, z, k, { flip: coin(), dark: 1.5 });
  };
  for (let i = 0, z = -5.5; z > edge; z -= 4.8, i += 1) {
    const side = i % 2 ? 1 : -1;
    tree(pathX(z) + side * (6.4 + rng() * 2.2), z, 0.92 + rng() * 0.25);
    tree(pathX(z) - side * (9.5 + rng() * 4), z - 1.5, 1 + rng() * 0.3);
  }

  /* the meadow: loose groups of large flowers at its near corners, then drifts, then a soft edge of far trees */
  const last = viewAt(WALK.meadow, page);
  const outer = (page.column.x / page.h - last.lens[1]) / last.lens[0];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i += 1) {
      const d = 2.7 + i * 0.52 + rng() * 0.3;
      const x = last.eye[0] - side * outer * d + side * (0.25 + rng() * 1.5) * (0.35 + d * 0.16);
      plant(coin() ? "moonplant-a" : "moonplant-b", x, last.eye[2] - d, 0.9 + rng() * 0.25, 0.135, 4);
      if (rng() > 0.55) card("umbel", x + side * 0.5, last.eye[2] - d - 0.3, 0.8 + rng() * 0.3, { flip: coin() });
    }
  }
  for (let z = -56; z > -84; z -= 0.75) {
    for (let i = 0; i < 4; i += 1) {
      const d = Math.max(1, WALK.meadow - z);
      const x = pathX(z) + (rng() - 0.5) * (7 + d * 2.2);
      if (Math.abs(x - pathX(z)) > 1.6) card(coin() ? "grass-a" : "grass-b", x, z + rng() * 0.6, 0.8 + rng() * 0.6, { flip: coin(), moon: 0.34 });
    }
  }
  for (let band = 0, d = 11.5; d < 78; band += 1, d *= 1.115) {
    const z = WALK.meadow - d;
    const wide = d * 2.6;
    const step = 2.7 + d * 0.02;
    for (let x = -wide / 2; x < wide / 2; x += step * (0.8 + rng() * 0.5)) {
      // Drifts: the flowers stand in long tongues with dark grass and mist between them.
      const field = Math.sin(x * 0.21 + band * 1.9) + Math.sin(x * 0.083 - band * 0.7 + 1.3) * 0.9;
      if (field < 0.15 - smooth(20, 60, d) * 0.7) continue;
      const at = pathX(z) + x;
      if (Math.abs(x) < 2.7) continue;
      const k = 0.95 + rng() * 0.3;
      const flip = coin();
      const ring = Math.min(DRIFT_RINGS - 1, Math.floor(((Math.hypot(x, d - 6) - 5) / 62) * DRIFT_RINGS));
      // Some of them stand in the light, some in the shade of a cloud: never one white band.
      const light = 0.34 + 0.5 * smooth(-0.6, 1.5, Math.sin(at * 0.17 + band * 0.9) + 0.5 * Math.sin(at * 0.45 - band)) + 0.16 * rng();
      card("drift-shut", at, z, k, { flip, moon: 0.6 });
      card("drift-open", at, z + 0.01, k, { flip, moon: light, own: light, actor: ACTOR.drift + Math.max(0, ring) });
    }
    mist(pathX(z) + (rng() - 0.5) * wide * 0.5, 0.45, z - d * 0.05, wide * 0.8, 1.1 + d * 0.02, 0.34 + 0.2 * rng());
  }
  for (let i = 0; i < 17; i += 1) card("farwood", (i - 8) * 15 + rng() * 7, WALK.meadow - 84 - rng() * 18, 0.42 + rng() * 0.26, { y: -0.3, flip: coin(), moon: 0.32 });

  /* mist along the path, and behind the lanterns, where it catches their light */
  for (const [x, z] of [STAGE_LAMP, [pathX(-26.5) + 1.7, -26.5], [pathX(-48.5) + 1.1, -48.5]]) mist(x, 1.25, z - 0.85, 5.2, 3, 0.66);
  for (let z = -6; z > edge; z -= 3.6) {
    const side = rng() - 0.5;
    mist(pathX(z) + side * 5, 0.42 + rng() * 0.3, z, 5.5 + rng() * 4, 1 + rng() * 0.8, (z < -41 ? 0.5 : 0.3) + 0.16 * rng());
  }

  rows.sort((a, b) => a.z - b.z);
  const solid = rows.filter((row) => row.solid).reverse();
  blooms.sort((a, b) => a.at[2] - b.at[2]);
  const bloomRuns: Garden["bloomRuns"] = [];
  blooms.forEach((bloom, i) => {
    const run = bloomRuns.at(-1);
    if (run && bloom.at[2] - run.z < 0.4) run.count += 1;
    else bloomRuns.push({ z: bloom.at[2], first: i, count: 1 });
  });
  return {
    cards: new Float32Array(rows.flatMap((row) => row.data)),
    z: new Float32Array(rows.map((row) => row.z)),
    solid: new Float32Array(solid.flatMap((row) => row.data)),
    solidDepth: new Float32Array(solid.map((row) => -row.z)),
    blooms: blooms.map(({ at, story, rank, size }) => ({ at, story, rank, size })),
    bloomData: new Float32Array(blooms.flatMap((b) => [...b.at, b.size, ...b.facing, b.seed, 0, 0, b.sway, 0])),
    bloomRuns,
    lamps,
    cocoons,
    bough: line,
    boughZ: BOUGH_Z,
    darks: darks.sort((a, b) => a.z - b.z),
  };
}

/* ------------------------------------------------------------------ flagstones */

/** Texels of one stone: its place and seeds, its tilt and height, then 32 radii in eight texels. */
export const STONE_TEXELS = 10;

export interface Stones {
  /** RGBA rows of STONE_TEXELS, from near the gate to the end of the path. */
  data: Float32Array;
  count: number;
  /** How far along the path each stone lies (-z), rising. */
  depth: Float32Array;
}

/** Relaxed points along the path; each stone is the rounded cell around its point. `breathe` lets the page in between. */
export async function layStones(from: number, to: number, breathe: () => Promise<void>): Promise<Stones> {
  const rng = createRng(41);
  const at: [number, number][] = [];
  for (let z = from; z > to; z -= 0.3) for (const u of [-0.62, 0, 0.62]) if (rng() > 0.1) at.push([u + (rng() - 0.5) * 0.4, z + (rng() - 0.5) * 0.32]);
  const REACH = 9;
  for (let pass = 0; pass < 16; pass += 1) {
    if (pass % 4 === 3) await breathe();
    at.forEach((a, i) => {
      let fx = 0;
      let fz = 0;
      for (let j = Math.max(0, i - REACH); j < Math.min(at.length, i + REACH + 1); j += 1) {
        if (j === i) continue;
        const dx = a[0] - at[j][0];
        const dz = a[1] - at[j][1];
        const square = dx * dx + dz * dz;
        if (square > 0.36) continue;
        const d = Math.sqrt(square) + 1e-4;
        const push = Math.max(0, 0.6 - d) * 0.35;
        fx += (dx / d) * push;
        fz += (dz / d) * push;
      }
      a[0] = clamp(a[0] + fx, -0.8, 0.8);
      a[1] += fz;
    });
  }
  const kept = at
    .map((a, i) => ({ a, i }))
    .filter(() => rng() > 0.07)
    .sort((p, q) => q.a[1] - p.a[1]);
  const data = new Float32Array(kept.length * STONE_TEXELS * 4);
  for (const [row, { a, i }] of kept.entries()) {
    if (row % 240 === 0) await breathe();
    // Directions in which something is in the way, each already divided by the room there is.
    const right = 1.12 - a[0] + rng() * 0.1;
    const left = 1.12 + a[0] + rng() * 0.1;
    const around: [x: number, z: number][] = [
      [1 / right, 0],
      [-1 / left, 0],
    ];
    for (let j = Math.max(0, i - 12); j < Math.min(at.length, i + 13); j += 1) {
      const dx = at[j][0] - a[0];
      const dz = at[j][1] - a[1];
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d < 0.01 || d > 1.5) continue;
      const room = d * Math.max(0.06, d / 2 - 0.02 - rng() * 0.012);
      around.push([dx / room, dz / room]);
    }
    const x = a[0] + pathX(a[1]);
    const o = row * STONE_TEXELS * 4;
    data.set([x, a[1], rng(), rng(), (rng() - 0.5) * 0.06, stoneY(x, a[1])], o);
    for (let k = 0; k < 32; k += 1) {
      const th = (k / 32) * 2 * Math.PI;
      const [c, d] = [Math.cos(th), Math.sin(th)];
      let sum = 0;
      for (const [ax, az] of around) {
        const reach = c * ax + d * az;
        if (reach <= 0) continue;
        const square = reach * reach;
        const fourth = square * square;
        sum += fourth * fourth * square * reach;
      }
      data[o + 8 + k] = Math.min(0.62, sum ** (-1 / 11));
    }
  }
  return withParapet(data, kept.length, rng);
}

/** Dry stone walls along the bridge: thicker, longer stones laid in courses. */
const PARAPET = { reach: 2.9, side: 1.26, courses: 3, length: 0.37, rise: 0.12 } as const;

/** Adds the walls and sorts everything along the path. */
function withParapet(path: Float32Array, count: number, rng: () => number): Stones {
  const size = STONE_TEXELS * 4;
  const rows = Array.from({ length: count }, (_, i) => path.subarray(i * size, (i + 1) * size));
  for (const side of [-1, 1]) {
    for (let course = 0; course < PARAPET.courses; course += 1) {
      for (let along = -PARAPET.reach + (course % 2) * 0.18; along < PARAPET.reach; along += PARAPET.length) {
        const z = BROOK_Z + along + (rng() - 0.5) * 0.06;
        const x = pathX(z) + side * (PARAPET.side + 0.02 * course + (rng() - 0.5) * 0.04);
        const row = new Float32Array(size);
        const base = Math.max(groundY(x, z), bridgeY(z) - 0.12);
        row.set([x, z, rng(), rng(), (rng() - 0.5) * 0.05, base + course * PARAPET.rise, 0.9]);
        const [half, wide] = [PARAPET.length * (0.5 + 0.04 * rng()), 0.15 + 0.03 * rng()];
        for (let k = 0; k < 32; k += 1) {
          const th = (k / 32) * 2 * Math.PI;
          // A rounded block: longer along the path than across it.
          row[8 + k] = (Math.abs(Math.cos(th) / wide) ** 5 + Math.abs(Math.sin(th) / half) ** 5) ** (-1 / 5);
        }
        rows.push(row);
      }
    }
  }
  rows.sort((a, b) => b[1] - a[1]);
  const data = new Float32Array(rows.length * size);
  rows.forEach((row, i) => data.set(row, i * size));
  return { data, count: rows.length, depth: new Float32Array(rows.map((row) => -row[1])) };
}

/** Stones lie on the soil, and on the bridge over the brook. */
const stoneY = (x: number, z: number) => Math.max(groundY(x, z), bridgeY(z) - 0.02 - 4 * Math.max(0, Math.abs(z - BROOK_Z) - 2.6));
