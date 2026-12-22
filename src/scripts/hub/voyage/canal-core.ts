// Where everything stands along the canal (pure). Positions that make a picture are set by hand,
// per stop; the growth between them is seeded, so the same week shows the same canal.

import { createRng } from "../../_shared/scene-runtime";
import { boatZ, canalX } from "./camera-core";
import { LEG_M, type JourneySide } from "./journey-core";

export const PLATES = [
  "lamphu-a",
  "lamphu-b",
  "lamphu-c",
  "nipa-a",
  "nipa-b",
  "house-a",
  "house-b",
  "far-bank",
  "branch-near",
  "bow",
  "barge",
  "barge-b",
  "lily",
  "bloom",
] as const;
export type PlateName = (typeof PLATES)[number];

export interface PlateInfo {
  file: string;
  /** Card size in metres. */
  w: number;
  h: number;
  /** Fraction of the height below the waterline. The lily bed lies flat: its height is that of an oblique view. */
  ground: number;
  /** [u, v, depth]: canopy points for fireflies; window centres of a house; the flame of the bow. */
  points: [number, number, number][];
}
export type PlateSet = Record<PlateName, PlateInfo>;

export interface Card {
  plate: PlateName;
  /** Centre of the card on the water, in metres. */
  x: number;
  z: number;
  /** Lifts the card off the waterline (overhanging branches). */
  y: number;
  scale: number;
  flip: boolean;
  /** Brightness of the moonlight it receives. */
  moon: number;
  seed: number;
  /** Fireflies it carries. */
  flies: number;
  /** House cards: index into Canal.houses. */
  house: number;
}

export interface House {
  stop: number;
  side: -1 | 1;
  x: number;
  z: number;
  /** 1 for an open story, less for the quieter ones. */
  light: number;
}

export interface Barge {
  side: -1 | 1;
  x: number;
  z: number;
}

export interface Canal {
  /** Far to near. */
  cards: Card[];
  houses: House[];
  /** Covered boats on their way here, one for each story that is still coming. */
  barges: Barge[];
  /** z of the mist sheets, far to near. */
  mists: { z: number; x: number; w: number; h: number; seed: number }[];
  lamps: { x: number; y: number; z: number }[];
  /** z of the boat at the last stop, where the canal opens. */
  mouthZ: number;
}

/**
 * The boats lie this far ahead when the row of coming stories is on the screen: about two thirds of
 * the way, a little past the last house. [side, metres from the centre line, metres past the mark].
 */
const BARGES: readonly [side: -1 | 1, out: number, ahead: number][] = [
  [-1, 1.7, 14],
  [1, 5, 18.5],
];
/** Where the boats lie from the eye when their row is in the middle of the screen. */
export const BARGE_AHEAD = 13;

/** The oblique view the lily bed was rendered from, as the sine of its angle above the water. */
const LILY_TILT = Math.sin((12 * Math.PI) / 180);
/** Beds beside the lane on the way, and the wide ones at the open water: [x from the centre, z, size]. */
const LILIES_ON_THE_WAY: readonly [x: number, z: number, size: number][] = [
  [-4.1, -19, 0.8],
  [4.2, -33, 0.9],
  [-4.4, -45, 0.8],
  [4.6, -53, 0.8],
];
const LILIES_AT_THE_END: readonly [x: number, z: number, size: number][] = [
  [-3.7, -8.6, 1],
  [3.9, -8.2, 1],
  [-7.6, -13.5, 1.2],
  [1.1, -14.5, 1.1],
  [8.2, -14, 1.2],
  [-2.6, -21, 1.3],
  [5.4, -22, 1.3],
];
/** Where flowers stand in a bed, in shares of its half size. */
const BLOOMS: readonly [x: number, z: number][] = [
  [-0.44, 0.12],
  [0.3, -0.16],
  [0.08, 0.44],
  [-0.62, -0.3],
  [0.68, 0.36],
];

/** Metres from the boat to the house of the stop it is level with. */
export const HOUSE_AHEAD = 15.5;
/** From the centre line to the middle of a house. */
const HOUSE_OUT = 7.4;
/** Trees never stand closer to the centre line than their crown plus this. */
const OPEN_WATER = 2.3;

/** The canal the author approved; another number grows another one. */
export const CANAL_SEED = 1882661989;
/** Lights in a full crown. Every tree gets its own share of it, from crowded to nearly empty. */
const TREE_LIGHTS = 1150;

/** Two weeping crowns that hang over the water, and a tall one that stands alone against the sky. */
const TREES = ["lamphu-a", "lamphu-c", "lamphu-b"] as const;
/** Height in metres each tree is planted at, whatever the size of its plate. */
const TREE_H = [10.8, 9.6, 16];
const HERO = 2;

/** Palm fronds and the far shore take less of the moon than the crowns do. */
const MOON_ON: Partial<Record<PlateName, number>> = { "nipa-a": 0.42, "nipa-b": 0.42, "far-bank": 0.4 };

/**
 * Where in the random stream each part of the canal starts. With a place of its own, no part moves
 * when the journey gets longer or shorter; these places keep the arrival picture the author approved.
 */
const DRAWS = { arrival: 24, left: { front: 31, back: 116 }, right: { front: 201, back: 291 }, mist: 399, water: 470 };
/** What createRng adds to its state per draw. */
const RNG_STEP = 0x6d2b79f5;

export function layoutCanal(sides: readonly JourneySide[], plates: PlateSet, seed: number): Canal {
  let rng = createRng(seed);
  const startAt = (draws: number) => {
    rng = createRng(seed + draws * RNG_STEP);
  };
  const between = (a: number, b: number) => a + (b - a) * rng();
  const last = Math.max(0, sides.length - 1);
  const mouthZ = boatZ(last);
  const cards: Card[] = [];
  const houses: House[] = [];

  const add = (plate: PlateName, x: number, z: number, more: Partial<Card> = {}) => {
    cards.push({ plate, x, z, y: 0, scale: 1, flip: false, moon: MOON_ON[plate] ?? 1, seed: rng(), flies: 0, house: -1, ...more });
  };
  /** A tree whose crown ends `reach` metres from the centre line. */
  const tree = (kind: number, side: number, z: number, reach: number, size: number, more: Partial<Card> = {}) => {
    const plate = TREES[kind % TREES.length];
    const scale = (size * TREE_H[kind % TREES.length]) / plates[plate].h;
    const x = canalX(z) + side * (reach + (plates[plate].w * scale) / 2);
    add(plate, x, z, { scale, flies: TREE_LIGHTS, ...more });
  };

  // Houses, on the side their section asks for; a centred stop between the ends shows two quiet ones.
  sides.forEach((side, stop) => {
    if (stop === 0 || stop === last) return;
    const z = -stop * LEG_M - HOUSE_AHEAD;
    const spots: [side: -1 | 1, dz: number, light: number, scale: number][] =
      side === 0
        ? [
            [-1, 0, 0.5, 0.86],
            [1, -5, 0.42, 0.8],
          ]
        : [[side, 0, 1, 1]];
    spots.forEach(([at, dz, light, scale], i) => {
      // The roof of b takes the moon from the left; a has its lit veranda on the left of the plate,
      // so on the left bank it is mirrored and still looks at the canal.
      const plate = at > 0 ? "house-b" : "house-a";
      const x = canalX(z + dz) + at * HOUSE_OUT;
      houses.push({ stop, side: at, x, z: z + dz, light });
      add(plate, x, z + dz, { scale, house: houses.length - 1, moon: 0.9, flip: at < 0 });
      // Each house stands in growth: a tree behind it, palms at its feet.
      tree(stop % 2, at, z + dz - 4.6, 5.4, 1.08, { moon: 0.8 });
      add("nipa-a", x + at * 4.6, z + dz + 1.4, { scale: 0.92 });
      add("nipa-b", x - at * 4.3, z + dz - 1.2, { scale: 0.7 });
    });
  });

  /** Keeps the line of sight from a stop to its house open. */
  const clear = (side: number, z: number, depth: number) =>
    houses.every((house) => house.side !== side || z < house.z - 3 - depth || z > house.z + HOUSE_AHEAD - 4);

  // Arrival: a weeping crown frames the left edge, the tall tree carries the moon in its upper
  // branches, and the right bank recedes in two clear steps.
  startAt(DRAWS.arrival);
  tree(0, -1, -9.5, 3.6, 1.06, { moon: 1.1 });
  tree(HERO, -1, -27, 2.4, 0.95, { moon: 1.1 });
  tree(1, 1, -9.4, 3.5, 1.1);
  tree(0, 1, -17, 3.1, 1);
  add("nipa-b", canalX(-14) - 7.2, -14, { scale: 0.8 });
  add("nipa-a", canalX(-19) + 6.4, -19, { scale: 0.8, flip: true });
  add("branch-near", canalX(-3) + 1.62, -3.2, { y: 1.86, scale: 0.8, moon: 0.7 });

  // Front rows, walked down each bank with uneven steps.
  for (const side of [-1, 1] as const) {
    const draws = side < 0 ? DRAWS.left : DRAWS.right;
    startAt(draws.front);
    let z = side < 0 ? -33 : -25.5;
    let kind = side < 0 ? 0 : 1;
    while (z > mouthZ - 2) {
      if (clear(side, z, 0)) {
        kind += 1;
        tree(kind % 2, side, z, between(OPEN_WATER + 0.6, OPEN_WATER + 2.6), between(0.84, 1.14), { flip: rng() < 0.3 });
        if (rng() < 0.62) {
          const at = z + between(1.4, 3);
          add(rng() < 0.5 ? "nipa-a" : "nipa-b", canalX(at) + side * between(6, 7.6), at, { scale: between(0.7, 1), flip: rng() < 0.5 });
        }
      }
      z -= between(6.2, 10.4);
    }
    // Second row: larger, further out, only a few lights in it.
    startAt(draws.back);
    z = -14;
    while (z > mouthZ - 12) {
      // Now and then the tall one looks over the rest.
      const back = rng() < 0.3 ? HERO : Math.floor(rng() * 2);
      tree(back, side, z, between(9.5, 14), back === HERO ? 0.95 : between(1.15, 1.45), { moon: 0.75, flip: rng() < 0.4, flies: 420 });
      z -= between(9, 14);
    }
    for (let far = -26; far > mouthZ - 20; far -= 25) {
      add("far-bank", canalX(far) + side * (plates["far-bank"].w / 2 + 6), far, { flip: side > 0 });
    }
  }

  // Tiny lamps far down the canal, two or three in sight: always ahead, never reached.
  const lamps: Canal["lamps"] = [];
  for (let z = -58; z > mouthZ - 60; z -= 26) {
    lamps.push({ x: canalX(z) + 1.5 * Math.sin(z * 1.7), y: 0.9 + 0.25 * Math.sin(z), z });
  }

  // Landing: two last trees frame an open sheet of water under the moon.
  if (last > 0) {
    tree(0, -1, mouthZ - 10, 6.6, 1.1);
    tree(1, 1, mouthZ - 10, 3.4, 1.15);
    tree(HERO, 1, mouthZ - 27, 8.5, 0.9);
    add("nipa-a", canalX(mouthZ - 13) + 7, mouthZ - 13);
    for (const [x, z] of [
      [-38, -74],
      [36, -82],
      [2, -112],
    ]) {
      // The far shore answers: its lights are the last to join and the first seen across the water.
      add("far-bank", canalX(mouthZ) + x, mouthZ + z, { flip: x > 0, flies: 1500 });
    }
  }

  const mists: Canal["mists"] = [];
  // A pocket of mist lies at the feet of every house.
  for (const house of houses) mists.push({ z: house.z + 1.3, x: house.x, w: 22, h: 2.6, seed: rng() });
  startAt(DRAWS.mist);
  for (let z = -11; z > mouthZ - 100; z -= between(10, 14)) {
    mists.push({ z, x: canalX(z), w: 60, h: between(2.2, 4.2), seed: rng() });
  }
  startAt(DRAWS.water);
  const barges: Barge[] = [];
  const bed = (x: number, z: number, size: number, sparse: number) => {
    const flip = rng() < 0.5;
    add("lily", canalX(z) + x, z, { scale: size, flip });
    const half = (plates.lily.w * size) / 2;
    for (const [u, v] of BLOOMS) {
      if (rng() < sparse) continue;
      add("bloom", canalX(z) + x + (flip ? -u : u) * half, z - v * half, { scale: between(0.85, 1.35), flip: rng() < 0.5 });
    }
  };
  if (last > 0) {
    BARGES.forEach(([side, out, ahead], i) => {
      const z = boatZ(last - 1) - ahead;
      const x = canalX(z) + side * out;
      add(i === 0 ? "barge" : "barge-b", x, z, { house: houses.length + i, flip: side > 0 });
      barges.push({ side, x, z });
      mists.push({ z: z + 0.9, x, w: 14, h: 1.3, seed: rng() });
    });
    for (const [x, z, size] of LILIES_ON_THE_WAY) if (z > mouthZ + 12) bed(x, z, size, 0.5);
    for (const [x, ahead, size] of LILIES_AT_THE_END) bed(x, mouthZ + ahead, size, 0.1);
  }
  cards.sort((a, b) => a.z - b.z);
  mists.sort((a, b) => a.z - b.z);
  return { cards, houses, barges, mists, lamps, mouthZ };
}

/* ------------------------------------------------------------------ instances */

export const KIND = { plate: 0, fly: 1, halo: 2, mist: 3 } as const;
/** Floats per instance: position and kind, size and layer and flip, look. */
export const STRIDE = 12;
/** Neighbours that flash a moment apart: many lights for one oscillator. */
export const LIGHTS_PER_FLY = 9;
/** Spread of such a group against the width of its card. */
const GROUP = 0.052;

/** One oscillator of the synchrony model; LIGHTS_PER_FLY points of light share it. */
export interface Fly {
  x: number;
  z: number;
  /** Where its tree stands; loose ones have their own spot. */
  treeX: number;
  treeZ: number;
  /** Row of its card in the glow map. */
  row: number;
  /** Cell of that row (0..7: four across, two up). Drifting fireflies light no tree: row -1. */
  cell: number;
}

export interface Instances {
  /** Sorted far to near, so one draw call composites correctly for a camera that looks down -z. */
  data: Float32Array;
  /** z of every instance, ascending. */
  z: Float32Array;
  /** The plates alone, near to far, and their -z, ascending. */
  solid: Float32Array;
  solidDepth: Float32Array;
  flies: Fly[];
  /** Cards with a row in the glow map. */
  glowRows: number;
}

/** Turns the layout into one sorted instance buffer. */
export function buildInstances(canal: Canal, plates: PlateSet, seed: number): Instances {
  const rng = createRng(seed ^ 0x51f1);
  const rows: { z: number; v: number[] }[] = [];
  const flies: Fly[] = [];
  let glowRows = 0;

  for (const card of canal.cards) {
    const plate = plates[card.plate];
    const w = plate.w * card.scale;
    const flat = card.plate === "lily";
    const h = (flat ? plate.h / LILY_TILT : plate.h) * card.scale;
    // A boat is placed by its lamp slot every frame, so what belongs to it is stored around x = 0.
    const afloat = card.house >= canal.houses.length;
    const left = afloat ? 0 : card.x;
    const layer = PLATES.indexOf(card.plate);
    const bottom = card.y - plate.ground * h;
    const row = card.flies > 0 ? glowRows++ : -1;
    // look.z: a glow row (0 and up), a house (-2 and down) or neither (-1).
    const link = card.house >= 0 ? -2 - card.house : row;
    rows.push({ z: card.z, v: [left, flat ? 0 : bottom, card.z, KIND.plate, w, h, layer, card.flip ? 1 : 0, card.seed, card.moon, link, card.y] });

    const at = (point: readonly [number, number, number]) => ({
      x: left + ((card.flip ? 1 - point[0] : point[0]) - 0.5) * w,
      y: bottom + point[1] * h,
    });
    if (afloat) {
      for (const [i, point] of plate.points.entries()) {
        const { x, y } = at(point);
        const wide = i === 0 ? 1.9 : 2.8;
        rows.push({ z: card.z + 0.05, v: [x, y, card.z + 0.05, KIND.halo, wide, wide, layer, 0, rng(), i === 0 ? 1.5 : 0.6, link, 0] });
      }
      rows.push({ z: card.z + 1, v: [at(plate.points[0]).x, 0.12, card.z + 1, KIND.halo, 5.5, 1.3, layer, 0, rng(), 0.8, link, 0] });
    } else if (card.house >= 0) {
      const light = canal.houses[card.house].light;
      for (const point of plate.points) {
        const { x, y } = at(point);
        rows.push({ z: card.z + 0.05, v: [x, y, card.z + 0.05, KIND.halo, 3.6, 3.6, 0, 0, rng(), light, link, 0] });
      }
      // Window light that lies on the mist over the water.
      rows.push({ z: card.z + 1.8, v: [at(plate.points[0]).x, 0.25, card.z + 1.8, KIND.halo, 11, 2.6, 0, 0, rng(), 0.8 * light, link, 0] });
    }
    if (row < 0) continue;
    // Crowded trees next to sparse ones: the eye needs dark crowns to see the bright ones.
    const share = 0.10 + 0.90 * Math.pow(Math.abs(Math.sin(card.seed * 37.7)), 1.6);
    const groups = Math.round((card.flies * share) / LIGHTS_PER_FLY);
    for (let i = 0; i < groups; i += 1) {
      const point = plate.points[Math.floor(rng() * plate.points.length)];
      const spot = at(point);
      const z = card.z + 0.06 + 0.25 * (point[2] + 1);
      const u = card.flip ? 1 - point[0] : point[0];
      const cell = Math.min(3, Math.floor(u * 4)) + 4 * Math.min(1, Math.floor(point[1] * 2));
      flies.push({ x: spot.x, z, treeX: card.x, treeZ: card.z, row, cell });
      for (let k = 0; k < LIGHTS_PER_FLY; k += 1) {
        const turn = rng() * 2 * Math.PI;
        const far = GROUP * w * Math.sqrt(rng());
        const y = spot.y + 0.8 * far * Math.sin(turn);
        if (y < 0.3) continue;
        rows.push({ z, v: [spot.x + far * Math.cos(turn), y, z, KIND.fly, 1, 1, 0.03, 0, rng(), 1, flies.length - 1, card.seed] });
      }
    }
  }
  // A few loose ones wander over the open water.
  for (let z = -3; z > canal.mouthZ - 34; z -= 0.5 + 2.6 * rng()) {
    const x = canalX(z) + (rng() - 0.5) * 10;
    const y = 0.35 + 2.6 * rng() * rng();
    rows.push({ z, v: [x, y, z, KIND.fly, 1, 1, 0.55, 0, rng(), 1, flies.length, 0] });
    flies.push({ x, z, treeX: x, treeZ: z, row: -1, cell: 0 });
  }
  for (const { x, y, z } of canal.lamps) rows.push({ z, v: [x, y, z, KIND.halo, 1.7, 1.7, 0, 0, rng(), 4.4, -1, 0] });
  for (const mist of canal.mists) {
    rows.push({ z: mist.z, v: [mist.x, -0.05, mist.z, KIND.mist, mist.w, mist.h, 0, 0, mist.seed, 1, -1, 0] });
  }

  rows.sort((a, b) => a.z - b.z);
  const data = new Float32Array(rows.length * STRIDE);
  rows.forEach((row, i) => data.set(row.v, i * STRIDE));
  const plateRows = rows.filter((row) => row.v[3] === KIND.plate).reverse();
  return {
    data,
    z: Float32Array.from(rows, (row) => row.z),
    solid: Float32Array.from(plateRows.flatMap((row) => row.v)),
    solidDepth: Float32Array.from(plateRows, (row) => -row.z),
    flies,
    glowRows,
  };
}

/** First index whose value is at least `value` in an ascending array. */
export function lowerBound(values: Float32Array, value: number): number {
  let lo = 0;
  let hi = values.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (values[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
