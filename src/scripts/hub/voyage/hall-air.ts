// What moves in the library's air (pure): loose leaves that ride the draught up the side aisles and
// burn into sparks, small volumes that fly there, and the sparks themselves. Places are page px as in
// hall-core.ts; nothing here draws or reads the page.

import { LEAF_STRIDE, LIGHT_STRIDE, MAX_LEAVES, MAX_SPARKS, WALL_TOP, WALL_X, type Rgb } from "./hall-core";

const TAU = Math.PI * 2;
/** A leaf's own size in page px, and the pictures it may carry. */
const LEAF = { w: 46, h: 65 } as const;
const BURN_S = 1.25;
const EMBER: Rgb = [1, 0.6, 0.22];
/** Fewer leaves drift by themselves than there is room for, so an answer to the reader always finds places. */
export const DRIFTING = 5;

export interface Leaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: [yaw: number, pitch: number, roll: number];
  spin: [number, number, number];
  curl: number;
  phase: number;
  scale: number;
  age: number;
  life: number;
  /** 0 whole, 1 gone. */
  burnt: number;
  side: -1 | 1;
  picture: number;
  seed: number;
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  power: number;
  rgb: Rgb;
  /** Where it is bound, for those that carry something; others drift. */
  to?: { x: number; y: number; from: { x: number; y: number }; bend: number; land(): void };
}

export interface Flyer {
  x: number;
  y: number;
  home: number;
  side: -1 | 1;
  phase: number;
  beat: number;
  kind: 0 | 1;
  hurry: number;
  heading: number;
  tilt: number;
}

/** Where the air is now: the reader's window on the page, and how wide an aisle is. */
export interface AirRoom {
  top: number;
  bottom: number;
  aisle: number;
  draught: number;
}

export interface Air {
  readonly leaves: readonly Leaf[];
  readonly sparks: readonly Spark[];
  readonly flyers: readonly Flyer[];
  /** Leaves that fly up out of a place, `push` the harder. */
  release(x: number, y: number, count: number, push?: number): void;
  puff(x: number, y: number, count?: number): void;
  comet(from: { x: number; y: number }, to: { x: number; y: number }, seconds: number, land: () => void): void;
  /** The volumes nearest to a place take off. */
  startle(x: number, y: number): boolean;
  /** New homes for the volumes when the page has a new length. */
  settle(pageHeight: number, aisle: number): void;
  step(dt: number, t: number, room: AirRoom): void;
  /** Something moves fast enough to need every frame. */
  readonly busy: boolean;
  writeLeaves(out: Float32Array, pictures: readonly (readonly [number, number, number, number, number])[]): number;
  writeSparks(out: Float32Array): number;
  clear(): void;
}

export function createAir(rng: () => number): Air {
  let leaves: Leaf[] = [];
  let sparks: Spark[] = [];
  let flyers: Flyer[] = [];
  let next = 1.5;
  const between = (a: number, b: number) => a + (b - a) * rng();

  const spark = (x: number, y: number, more: Partial<Spark> = {}) => {
    if (sparks.length >= MAX_SPARKS) return;
    sparks.push({ x, y, vx: between(-16, 16), vy: between(-34, -6), size: between(0.7, 1.7), age: 0, life: between(0.9, 2.4), power: between(0.5, 1.2), rgb: EMBER, ...more });
  };

  const leaf = (x: number, y: number, more: Partial<Leaf> = {}) => {
    if (leaves.length >= MAX_LEAVES - 1) return;
    leaves.push({
      x, y, vx: 0, vy: between(-46, -24),
      turn: [between(-0.5, 0.5), between(-0.9, -0.2), between(-0.5, 0.5)],
      spin: [between(-0.6, 0.6), between(-0.35, 0.35), between(-0.4, 0.4)],
      curl: between(0.4, 1.1), phase: between(0, TAU), scale: between(0.85, 1.2),
      age: 0, life: between(11, 19), burnt: 0, side: rng() < 0.5 ? -1 : 1, picture: Math.floor(rng() * 4), seed: rng(),
      ...more,
    });
  };

  return {
    get leaves() {
      return leaves;
    },
    get sparks() {
      return sparks;
    },
    get flyers() {
      return flyers;
    },

    release(x, y, count, push = 1) {
      for (let i = 0; i < count; i += 1) {
        const side = i % 2 === 0 ? -1 : 1;
        leaf(x + between(-60, 60), y + between(-14, 8), {
          side,
          vx: side * between(70, 330) * push,
          vy: -between(55, 125) * push,
          spin: [between(-2.6, 2.6), between(-1.6, 1.6), between(-1.8, 1.8)],
          life: between(5.5, 8.5),
          curl: between(0.7, 1.5),
        });
      }
    },

    puff(x, y, count = 9) {
      for (let i = 0; i < count; i += 1) spark(x + between(-14, 14), y + between(-10, 10), { rgb: [0.9, 0.72, 0.45], power: between(0.12, 0.4), vy: between(-26, 10), vx: between(-34, 34) });
    },

    comet(from, to, seconds, land) {
      if (sparks.length >= MAX_SPARKS) sparks.shift();
      sparks.push({ x: from.x, y: from.y, vx: 0, vy: 0, size: 2.3, age: 0, life: seconds, power: 2.4, rgb: [1, 0.78, 0.42], to: { ...to, from: { ...from }, bend: between(-0.28, 0.28), land } });
    },

    startle(x, y) {
      let found = false;
      for (const flyer of flyers) {
        if (Math.hypot(flyer.x - x, flyer.y - y) > 420) continue;
        flyer.hurry = 1;
        found = true;
      }
      return found;
    },

    settle(pageHeight, aisle) {
      flyers = [];
      if (aisle < 120) return;
      // One to a storey and side, first in the upper right, where the approved picture has it.
      for (let y = WALL_TOP + 190, i = 0; y < pageHeight - 420; y += 520, i += 1) {
        const side = i % 2 === 0 ? 1 : -1;
        flyers.push({ x: side * (WALL_X + aisle / 2), y, home: y, side, phase: rng() * TAU, beat: rng() * 8, kind: i % 3 === 1 ? 0 : 1, hurry: 0, heading: side, tilt: 0 });
      }
    },

    step(dt, t, room) {
      next -= dt;
      if (next <= 0) {
        next = between(2.6, 6);
        const drifting = leaves.filter((entry) => entry.burnt === 0).length;
        if (drifting < DRIFTING && room.aisle >= 90) {
          const side = rng() < 0.5 ? -1 : 1;
          leaf(side * (WALL_X + room.aisle * between(0.25, 0.8)), room.bottom + 60 - rng() * (room.bottom - room.top) * 0.5, { side });
        }
      }
      for (const entry of leaves) {
        entry.age += dt;
        // The draught draws every leaf to the middle of its aisle and up.
        const lane = entry.side * (WALL_X + Math.min(room.aisle, 420) * (0.5 + 0.22 * Math.sin(t * 0.37 + entry.phase)));
        const pull = room.aisle >= 90 ? 1 : 0;
        const settle = 1 - Math.exp(-dt * 0.85);
        entry.vx += ((lane - entry.x) * 0.42 * pull + 16 * Math.sin(t * 1.1 + entry.phase) + room.draught * 160 * entry.side - entry.vx) * settle;
        entry.vy += (-44 - 16 * Math.sin(t * 0.7 + entry.phase * 2) - room.draught * 130 - entry.vy) * settle;
        entry.x += entry.vx * dt;
        entry.y += entry.vy * dt;
        for (let i = 0; i < 3; i += 1) {
          entry.spin[i] += (0.35 * Math.sin(t * (0.6 + 0.2 * i) + entry.phase + i * 2) - entry.spin[i]) * (1 - Math.exp(-dt * 0.6));
          entry.turn[i] += entry.spin[i] * dt;
        }
        if (entry.age < entry.life && entry.y > room.top - 260) continue;
        const before = entry.burnt;
        entry.burnt = Math.min(1, entry.burnt + dt / BURN_S);
        if (Math.floor(entry.burnt * 7) > Math.floor(before * 7)) spark(entry.x + between(-18, 18), entry.y + between(-26, 26));
      }
      leaves = leaves.filter((entry) => entry.burnt < 1 && entry.y < room.bottom + 700);

      for (const entry of sparks) {
        entry.age += dt;
        if (entry.to) {
          const u = Math.min(1, entry.age / entry.life);
          const s = u * u * (3 - 2 * u);
          const { from, bend } = entry.to;
          const [dx, dy] = [entry.to.x - from.x, entry.to.y - from.y];
          const arch = 4 * s * (1 - s) * bend;
          entry.x = from.x + dx * s - dy * arch;
          entry.y = from.y + dy * s + dx * arch;
          if (u >= 1) entry.to.land();
          continue;
        }
        entry.vx *= Math.exp(-dt * 0.9);
        entry.vy += (-14 - entry.vy) * (1 - Math.exp(-dt * 0.7));
        entry.x += entry.vx * dt;
        entry.y += entry.vy * dt;
      }
      sparks = sparks.filter((entry) => entry.age < entry.life);

      for (const flyer of flyers) {
        flyer.hurry = Math.max(0, flyer.hurry - dt / 2.6);
        flyer.phase += dt * (0.16 + 0.5 * flyer.hurry);
        // It beats its covers a few times, then sails.
        const working = Math.max(flyer.hurry, Math.max(0, Math.sin(flyer.phase * 2.7)) * 0.7);
        flyer.beat += dt * (1.4 + 11 * working);
        const span = Math.min(room.aisle, 420);
        const [px, py] = [flyer.x, flyer.y];
        const x = flyer.side * (WALL_X + span * (0.5 + 0.24 * Math.sin(flyer.phase * 1.9)));
        const y = flyer.home + 92 * Math.sin(flyer.phase * 1.31 + 1) - 150 * Math.sin(Math.PI * Math.min(1, flyer.hurry));
        const follow = 1 - Math.exp(-dt * (1.2 + 2 * flyer.hurry));
        flyer.x += (x - flyer.x) * follow;
        flyer.y += (y - flyer.y) * follow;
        if (dt > 0) {
          const speed = (flyer.x - px) / dt;
          flyer.heading += (Math.max(-1, Math.min(1, speed / 12)) - flyer.heading) * (1 - Math.exp(-dt * 1.5));
          flyer.tilt += (Math.max(-0.4, Math.min(0.4, ((flyer.y - py) / dt) * 0.006)) - flyer.tilt) * (1 - Math.exp(-dt * 2));
        }
      }
    },

    get busy() {
      return sparks.some((entry) => entry.to) || flyers.some((entry) => entry.hurry > 0) || leaves.some((entry) => entry.age < 3 && Math.abs(entry.vy) > 70);
    },

    writeLeaves(out, pictures) {
      let count = 0;
      for (const entry of leaves) {
        const [yaw, pitch, roll] = entry.turn;
        const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
        const w = LEAF.w * entry.scale;
        const h = LEAF.h * entry.scale;
        const [sheet, ...uv] = pictures[entry.picture % pictures.length];
        const appear = Math.min(1, entry.age * 4);
        out.set(
          [
            entry.x, entry.y, w * (cr * cy - sr * sp * sy), w * (sr * cy + cr * sp * sy),
            h * -sr * cp, h * cr * cp, w * (cr * sy + sr * sp * cy), w * (sr * sy - cr * sp * cy),
            entry.curl, entry.phase + entry.age * 1.6, 0, entry.burnt,
            ...uv,
            sheet, 1, appear, entry.seed,
          ],
          count * LEAF_STRIDE,
        );
        count += 1;
      }
      return count;
    },

    writeSparks(out) {
      sparks.forEach((entry, i) => {
        const u = entry.age / entry.life;
        const fade = entry.to ? Math.min(1, u * 8) : Math.min(1, u * 6) * (1 - u) ** 1.4;
        out.set([entry.x, entry.y, entry.size, 0, ...entry.rgb, entry.power * fade, 3, 1, 0, 0], i * LIGHT_STRIDE);
      });
      return sparks.length;
    },

    clear() {
      leaves = [];
      sparks = [];
    },
  };
}
