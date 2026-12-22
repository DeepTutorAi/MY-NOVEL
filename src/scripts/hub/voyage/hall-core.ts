// Where everything of the library stands (pure). The unit is the CSS pixel of the page: x from the
// middle of the page column, y from the top of the page, so what stands in a scene window or beside
// the cards scrolls with them. Farther things keep the place they have at the top of the page and
// scroll slower. The side walls are laid out for any page height and window width from a few pieces.

import { createRng } from "../../_shared/scene-runtime";
import type { Rect } from "../world/types";

export const HALL_PLATES = [
  "dome", "far1", "far2", "ledge", "vol0", "vol1", "vol2", "vol3", "table", "floor", "front", "cells", "cornice",
  "window0", "window1", "window2", "ladder", "sconce", "lantern", "pile0", "pile1", "flyers",
  "sheet0", "sheet1", "sheet2", "sheet3", "leaf", "sky-dome", "sky-moon", "sky-star",
] as const;
export type HallPlateName = (typeof HALL_PLATES)[number];

export interface HallPlate {
  /** Sheet it is on, and its place there in px. */
  s: number;
  at: [x: number, y: number, w: number, h: number];
  /** Size on the page, and where the trimmed picture starts inside the full one. */
  css: [w: number, h: number];
  off: [x: number, y: number];
}
/** A flame on a plate: its place from the full picture's corner, its size, and how strong it burns. */
export type HallFlame = [x: number, y: number, size: number, power: number];
/** One shelf of one bay: place on the sheet in px, height on the page, 1 when it holds something rare. */
export type HallCell = [x: number, y: number, w: number, h: number, css: number, rare: number];

export interface HallSet {
  size: [w: number, h: number];
  sheets: number;
  plates: Record<HallPlateName, HallPlate>;
  cells: HallCell[];
  flames: Record<string, HallFlame[]>;
}

/** The side walls start this far from the middle of the column, just outside the cards. */
export const WALL_X = 541;
/** Width of one bay of shelves. */
export const BAY = 200.37;
/** The top of the cases; windows stand above it. */
export const WALL_TOP = 452;
/** Height of the cases' feet above the end of the page. */
export const FLOOR_UP = 103;
/** The far wall scrolls at this share of the page's speed. */
export const FAR_RATE = 0.558;
export const BALL_RATE = 0.786;
/** Where the repeated storeys of the far wall begin, below the dome's picture, and how tall one is. */
export const FAR_TOP = 924.6;
/** The great armillary: middle and radius. */
export const BALL = { x: 134, y: 146, r: 200 } as const;

/** Middles of the nine medallions on the dome's band, from the left. */
export const MEDALS: readonly { x: number; y: number }[] = Array.from({ length: 9 }, (_, i) => {
  const angle = ((i - 4) * 11.5 * Math.PI) / 180;
  const near = 7 / (9.5 + 2.87 * Math.cos(angle));
  return { x: 717.5 * Math.sin(angle) * near, y: 460 - 722.75 * near };
});
const MEDAL = { w: 78, h: 60 } as const;

const STOREY = 828;
/** Metres of the wall pieces in page px, up the wall. */
const UP = 249.05;
/** On the cornice's picture, from its top to the line between two storeys. */
const JOINT = 0.44 * UP;
/** A storey's first shelf stands this high above its joint; the board under it hides behind the plinth. */
const FIRST_SHELF = (0.1 - 0.036) * UP;
/** Shelves reach this close to the next joint; the arch hides where they stop. */
const LAST_SHELF = 0.17 * UP;
/** Wall candles of a storey, as shares of its height from the top, per side. */
const SCONCES = { left: [0.24, 0.78], right: [0.42, 0.88] } as const;
const SEED = 23;
/** A shelf comes back only after this many others. */
const MEMORY = 11;

/** Rare things keep this many shelves between them. */
const RARE_GAP = 4;

export const MODE = { strip: 0, wall: 1, picture: 2, glow: 3, table: 4, shade: 5 } as const;
/** x y w h | u0 v0 u1 v1 | sheet, speed, mode, haze | slot, tilt, brightness, turned round */
export const STRIDE = 16;

/** Room in the shaders' lists, and the floats of one entry. */
export const MAX_LAMPS = 28;
export const MAX_LEVELS = 128;
export const MOVING_CARDS = 24;
export const MAX_LEAVES = 24;
export const LEAF_STRIDE = 20;
export const MAX_SPARKS = 48;
export const LIGHT_STRIDE = 12;

export type Rgb = readonly [number, number, number];
export type LampKind = "wall" | "strip" | "far";
export interface Lamp {
  x: number;
  y: number;
  power: number;
  kind: LampKind;
  /** Share of the page's speed. */
  rate: number;
}
export interface Flame {
  x: number;
  y: number;
  size: number;
  lamp: number;
  rate: number;
}
export interface SkyPane {
  box: Rect;
  rate: number;
  kind: "dome" | "moon" | "star";
}

export interface HallPage {
  /** Width of the window and length of the page. */
  width: number;
  height: number;
  stage: Rect;
  mid: Rect;
  /** The shelf's heading stands on the scene; no candle may burn right beside it. */
  heading: Rect;
}

export interface HallLayout {
  /** Everything that never moves, from back to front. */
  still: Float32Array;
  /** Cards of `still` that stand behind the great armillary, behind the page's strips, and behind the volumes. */
  behindBall: number;
  behindStrips: number;
  behindVolumes: number;
  count: number;
  skies: SkyPane[];
  lamps: Lamp[];
  flames: Flame[];
  /** Where the four volumes stand on the ledge, by plate. */
  volumes: Rect[];
  /** The picture of the great book: the corner its plate starts from. */
  table: { x: number; y: number };
  /** Heights of the lines between two storeys, from the top. */
  joints: number[];
}

export interface CardSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  uv: readonly [number, number, number, number];
  sheet: number;
  rate?: number;
  mode?: number;
  haze?: number;
  slot?: number;
  tilt?: number;
  bright?: number;
  turned?: boolean;
}

/** Writes one card at `at` (in cards). */
export function writeCard(out: Float32Array, at: number, c: CardSpec): void {
  const [u0, v0, u1, v1] = c.uv;
  out.set(
    [
      c.x, c.y, c.w, c.h,
      c.turned ? u1 : u0, v0, c.turned ? u0 : u1, v1,
      c.sheet, c.rate ?? 1, c.mode ?? MODE.wall, c.haze ?? 0,
      c.slot ?? 0, c.tilt ?? 0, c.bright ?? 1, c.turned ? 1 : 0,
    ],
    at * STRIDE,
  );
}

/** A part of a plate, given in shares of it, as sheet coordinates. */
export function uvOf(set: HallSet, name: HallPlateName, part: readonly [number, number, number, number] = [0, 0, 1, 1]): [number, number, number, number] {
  const [x, y, w, h] = set.plates[name].at;
  const [sw, sh] = set.size;
  return [(x + part[0] * w) / sw, (y + part[1] * h) / sh, (x + part[2] * w) / sw, (y + part[3] * h) / sh];
}

/** Picks shelves so that none comes back soon and rare things stay rare. */
export function createShelfPicker(cells: readonly HallCell[], seed: number): () => number {
  const rng = createRng(seed);
  const recent: number[] = [];
  let sinceRare = RARE_GAP;
  return () => {
    let pick = 0;
    for (let tries = 0; tries < 24; tries += 1) {
      pick = Math.min(cells.length - 1, Math.floor(rng() * cells.length));
      if (recent.includes(pick)) continue;
      if (cells[pick][5] && sinceRare < RARE_GAP) continue;
      break;
    }
    sinceRare = cells[pick][5] ? 0 : sinceRare + 1;
    recent.push(pick);
    if (recent.length > Math.min(MEMORY, cells.length - 1)) recent.shift();
    return pick;
  };
}

/** The joints between storeys: the cases always end on the floor, whatever the length of the page. */
export function jointsOf(height: number): number[] {
  const floor = height - FLOOR_UP;
  const storeys = Math.max(1, Math.round((floor - WALL_TOP) / STOREY));
  return Array.from({ length: storeys + 1 }, (_, i) => WALL_TOP + ((floor - WALL_TOP) * i) / storeys);
}

export function layoutHall(set: HallSet, page: HallPage): HallLayout {
  const cards: CardSpec[] = [];
  const skies: SkyPane[] = [];
  const lamps: Lamp[] = [];
  const flames: Flame[] = [];
  const plateOf = (name: HallPlateName) => set.plates[name];
  /** A whole plate whose full picture starts at x, y. */
  const stand = (name: HallPlateName, x: number, y: number, more: Partial<CardSpec> = {}) => {
    const { css, off, s } = plateOf(name);
    cards.push({ x: x + off[0], y: y + off[1], w: css[0], h: css[1], uv: uvOf(set, name), sheet: s, ...more });
  };
  /** Flames of a plate, each its own lamp, or one lamp for all that stand together. */
  const light = (name: string, x: number, y: number, kind: LampKind, rate = 1, together = 0) => {
    const own: number[] = [];
    for (const [fx, fy, size, power] of set.flames[name] ?? []) {
      const at = { x: x + fx, y: y + fy };
      let lamp = together > 0 ? own.find((i) => Math.abs(lamps[i].x - at.x) < together && Math.abs(lamps[i].y - at.y) < together) : undefined;
      if (lamp === undefined) {
        lamp = lamps.length;
        lamps.push({ ...at, power, kind, rate });
        own.push(lamp);
      } else {
        lamps[lamp].power += power * 0.5;
      }
      flames.push({ ...at, size, lamp, rate });
    }
  };

  const bottom = page.height;
  const joints = jointsOf(bottom);

  // The night over the dome, then the dome itself with the band of medallions.
  skies.push({ box: { x: -546, y: -40, w: 1092, h: 660 }, rate: 0.42, kind: "dome" });
  stand("dome", -546, 0, { rate: FAR_RATE, mode: MODE.strip, haze: 0.1 });
  light("dome", -546, 0, "far", FAR_RATE);
  const dome = plateOf("dome");
  MEDALS.forEach(({ x, y }, slot) => {
    const top = Math.max(0, y - MEDAL.h / 2);
    const h = y + MEDAL.h / 2 - top;
    const [u, v] = [(x - MEDAL.w / 2 + 546) / dome.css[0], top / dome.css[1]];
    cards.push({
      x: x - MEDAL.w / 2, y: top, w: MEDAL.w, h, rate: FAR_RATE, mode: MODE.glow, slot,
      uv: uvOf(set, "dome", [u, v, u + MEDAL.w / dome.css[0], v + h / dome.css[1]]), sheet: dome.s,
    });
  });
  const behindBall = cards.length;
  /** Soft darkness; `round` for what stands on the floor, otherwise it fades from its left edge (or right, turned). */
  const shade = (x: number, y: number, w: number, h: number, strength: number, round: boolean, turned = false) => {
    cards.push({ x, y, w, h, uv: [0, 0, 1, 1], sheet: 0, mode: MODE.shade, slot: round ? 1 : 0, bright: strength, turned });
  };

  // The far wall, storey after storey.
  const reach = FAR_RATE * bottom + 900;
  for (let y = FAR_TOP, i = 0; y < reach; i += 1) {
    const name = i % 2 === 0 ? "far1" : "far2";
    stand(name, -546, y, { rate: FAR_RATE, mode: MODE.strip, haze: 0.2 });
    light(name, -546, y, "far", FAR_RATE);
    y += plateOf(name).css[1] - 0.5;
  }

  const behindStrips = cards.length;

  // The side walls keep the light of the hall from what is right behind them.
  if (page.width / 2 > WALL_X) {
    shade(-WALL_X - 2, 0, 130, bottom, 0.62, false);
    shade(WALL_X + 2 - 130, 0, 130, bottom, 0.62, false, true);
  }

  // What stands in the page's own strips.
  const table = { x: -556, y: page.mid.y + page.mid.h - 255 };
  stand("table", table.x, table.y, { mode: MODE.table });
  light("table", table.x, table.y, "strip");
  const ledge = { x: -556, y: page.stage.y + page.stage.h - 169 };
  stand("ledge", ledge.x, ledge.y, { mode: MODE.strip, slot: 1 });
  light("ledge", ledge.x, ledge.y, "strip");
  const behindVolumes = cards.length;
  const volumes = ([0, 1, 2, 3] as const).map((i) => {
    const { css, off } = plateOf(`vol${i}`);
    return { x: ledge.x + off[0], y: ledge.y + off[1], w: css[0], h: css[1] };
  });

  const half = page.width / 2;
  const front = plateOf("front");
  stand("front", -1300, bottom - 122, { mode: MODE.strip, slot: 1 });
  if (half > 1020) {
    for (const side of [-1, 1]) stand("front", side * front.css[0] - 1300, bottom - 122, { mode: MODE.strip, slot: 1, turned: true });
  }
  stand("floor", -546, bottom - 442, { mode: MODE.strip, slot: 1 });
  light("floor", -546, bottom - 442, "strip", 1, 46);

  // The side walls. The left one is the right one in a mirror.
  const bays = half > WALL_X ? Math.ceil((half - WALL_X) / BAY) : 0;
  const cornice = plateOf("cornice");
  const pane = plateOf("window0");
  for (const side of [-1, 1] as const) {
    if (bays === 0) break;
    const turned = side < 0;
    /** Left edge of a piece `w` wide that starts `x` px into the wall. */
    const wallX = (x: number, w: number) => (turned ? -WALL_X - x - w : WALL_X + x);
    const flameOn = (name: string, x: number, y: number, w: number, kind: LampKind = "wall") => {
      for (const [fx, fy, size, power] of set.flames[name] ?? []) {
        const at = { x: turned ? x + w - fx : x + fx, y: y + fy };
        flames.push({ ...at, size, lamp: lamps.length, rate: 1 });
        lamps.push({ ...at, power, kind, rate: 1 });
      }
    };
    const pick = createShelfPicker(set.cells, SEED + side);
    for (let bay = 0; bay < bays; bay += 1) {
      const x = wallX(bay * BAY, BAY);
      for (let k = joints.length - 2; k >= 0; k -= 1) {
        let y = joints[k + 1] - FIRST_SHELF;
        while (y > joints[k] + LAST_SHELF) {
          const [cx, cy, cw, ch, css] = set.cells[pick()];
          const [sw, sh] = set.size;
          y -= css;
          cards.push({ x, y, w: BAY, h: css, uv: [cx / sw, cy / sh, (cx + cw) / sw, (cy + ch) / sh], sheet: plateOf("cells").s, turned });
        }
      }
      // The first bay's window has something on its sill, a different thing on each side; the moon hangs in the left one.
      const name = bay > 0 ? "window0" : turned ? "window1" : "window2";
      const top = WALL_TOP + 0.03 * UP - pane.css[1];
      skies.push({ box: { x: x + 18, y: top, w: BAY - 36, h: pane.css[1] - 30 }, rate: 1, kind: turned && bay === 0 ? "moon" : "star" });
      stand(name, x, top, { turned });
      flameOn(name, x, top, BAY);
      joints.forEach((joint, k) => {
        // The topmost has no plinth above it, the last nothing under it.
        const from = k === 0 ? (JOINT - 1) / cornice.css[1] : 0;
        const to = k === joints.length - 1 ? JOINT / cornice.css[1] : 1;
        cards.push({ x, y: joint - JOINT + from * cornice.css[1], w: BAY, h: (to - from) * cornice.css[1], uv: uvOf(set, "cornice", [0, from, 1, to]), sheet: cornice.s, turned });
      });
    }

    const ladder = plateOf("ladder");
    const sconce = plateOf("sconce");
    for (let k = 0; k < joints.length - 1; k += 1) {
      const tall = joints[k + 1] - joints[k];
      if (turned && k >= joints.length - 3) {
        const foot = joints[k + 1] + (k === joints.length - 2 ? 12 : -30);
        stand("ladder", wallX(139 - ladder.css[0] / 2, ladder.css[0]), foot - ladder.css[1] + 7, { turned });
      }
      for (let post = 0; post <= bays; post += 2) {
        for (const share of (post % 4 === 0) === turned ? SCONCES.left : SCONCES.right) {
          const x = wallX(post * BAY + 17 - sconce.css[0] / 2, sconce.css[0]);
          let y = joints[k] + share * tall;
          // Its flame burns some 60 px above its plate.
          if (post === 0 && y > page.heading.y - 10 && y < page.heading.y + page.heading.h + 150) y = page.heading.y + page.heading.h + 150;
          stand("sconce", x, y - (0.24 / 0.36) * sconce.css[1], { turned });
          flameOn("sconce", x, y - (0.24 / 0.36) * sconce.css[1], sconce.css[0]);
        }
      }
    }

    const floor = bottom - 66;
    for (const [name, x] of turned ? ([["pile1", 14]] as const) : ([["pile0", 128], ["lantern", 62]] as const)) {
      const { css } = plateOf(name);
      const at = wallX(x, css[0]);
      shade(at - css[0] * 0.2, floor - 16, css[0] * 1.4, 30, 0.75, true);
      stand(name, at, floor - css[1], { turned });
      flameOn(name, at, floor - css[1], css[0]);
    }
  }

  const still = new Float32Array(cards.length * STRIDE);
  cards.forEach((card, i) => writeCard(still, i, card));
  return { still, behindBall, behindStrips, behindVolumes, count: cards.length, skies, lamps, flames, volumes, table, joints };
}

const isNumbers = (value: unknown, length: number) => Array.isArray(value) && value.length === length && value.every(Number.isFinite);

/** Checks the manifest entry by entry; a broken one names what is wrong. */
export function readHall(json: unknown): HallSet {
  const set = json as Partial<HallSet> | null;
  if (!isNumbers(set?.size, 2) || !Number.isInteger(set?.sheets) || (set?.sheets ?? 0) < 1) throw new Error("hall.json: size or sheets is missing");
  for (const name of HALL_PLATES) {
    const plate = set?.plates?.[name];
    if (!plate || !Number.isInteger(plate.s) || plate.s >= (set?.sheets ?? 0) || !isNumbers(plate.at, 4) || !isNumbers(plate.css, 2) || !isNumbers(plate.off, 2)) {
      throw new Error(`hall.json: ${name} is missing or incomplete`);
    }
  }
  if (!set?.cells?.length || !set.cells.every((cell) => isNumbers(cell, 6) && cell[4] > 0)) throw new Error("hall.json: cells are missing or incomplete");
  if (!set.flames || !Object.values(set.flames).every((list) => list.every((flame) => isNumbers(flame, 4)))) throw new Error("hall.json: flames are incomplete");
  return set as HallSet;
}
