// What moves in the air of the painted rooms: each season's own pieces, dragonflies over the irises, flakes of gold
// leaf where a wall was touched, and paper lanterns and cranes over the country behind the last doors. All of it is a
// function of the time, so a frame needs no memory but the short lists of what the reader has set free. Pure.

import { clamp, doorZ, DEPTH, farthestRoom, mix, openingAt, roomAt, ROOMS, smooth, type Vec3 } from "./rooms-core";

/** As the shaders name them (bits.vert.glsl). */
export const KIND = { petal: 0, dragonfly: 1, leaf: 2, snow: 3, lantern: 4, gold: 5, wing: 6 } as const;
/** Numbers for one piece: place and size, turn, tilt, kind and opacity, two of its own, its light. */
export const BIT_STRIDE = 12;
export const MAX_BITS = 460;

const FALLING = 210;
const LANTERNS = 90;
/** Lanterns that rise even for a reader who has read nothing. */
const FIRST_LANTERNS = 56;
const LANTERN_S = 60;
const DRAGONFLIES = 3;
const BURST_S = 4.2;
const BURST_PIECES = 36;
const MAX_BURSTS = 5;
const FREED_S = 46;
const MAX_FREED = 10;
const FLOCK = 7;
/** Nothing falls closer to the eye than this: a petal there would be a white disc. */
const NEAR_M = 1.4;
/** How long the cranes need to cross the view. */
export const CRANES_S = 26;

interface Burst {
  at: Vec3;
  /** Away from the wall that was touched. */
  face: Vec3;
  room: number;
  born: number;
  seed: number;
}

export interface AirState {
  t: number;
  z: number;
  eye: Vec3;
  /** Metres the draught has carried everything to the side so far, and how fast it blows now. */
  drift: number;
  wind: number;
  /** Share of the shelf the reader has read, 0..1. */
  read: number;
  /** 0..1 on their way across the view; below 0 when there are none. */
  cranes: number;
}

export interface Air {
  /** Writes every piece in sight, far to near; returns how many. */
  write(out: Float32Array, state: AirState): number;
  burst(at: Vec3, face: Vec3, room: number, t: number): void;
  /** Sets a lantern free at a place of the open country. */
  release(at: Vec3, t: number): void;
}

const TAU = Math.PI * 2;
const fract = (v: number) => v - Math.floor(v);

/** Where a dragonfly is: it stands in the air, then darts to its next place. */
export function dragonflyAt(index: number, t: number, number: (n: number) => number): { at: Vec3; turn: number } {
  const beat = t / (2.6 + index * 0.55) + index * 7.3;
  const step = Math.floor(beat);
  const place = (n: number): Vec3 => {
    const k = n * 3 + index * 101;
    const side = (n + index) % 2 === 0 ? -1 : 1;
    return [side * mix(1.15, 2.25, number(k)), mix(0.95, 1.75, number(k + 1)), doorZ(1) - mix(0.7, 3.4, number(k + 2))];
  };
  const [from, to] = [place(step), place(step + 1)];
  const u = smooth(0.72, 0.95, fract(beat));
  const hover = 1 - Math.sin(Math.PI * u);
  const at: Vec3 = [
    mix(from[0], to[0], u) + 0.03 * hover * Math.sin(t * 2.1 + index * 4),
    mix(from[1], to[1], u) + 0.10 * Math.sin(Math.PI * u) + 0.022 * hover * Math.sin(t * 3.3 + index),
    mix(from[2], to[2], u),
  ];
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  return { at, turn: Math.atan2(dy * 0.5 + 0.12 * Math.abs(dx), dx) };
}

export function createAir(rng: () => number): Air {
  const table = Float32Array.from({ length: 1024 }, rng);
  const number = (n: number) => table[((Math.floor(n) % 1024) + 1024) % 1024];
  const own = (i: number, k: number) => table[(i * 10 + k) % 1024];
  let bursts: Burst[] = [];
  let freed: { at: Vec3; born: number; seed: number }[] = [];
  let made = 0;
  const rows = Array.from({ length: MAX_BITS }, () => new Float32Array(BIT_STRIDE));
  let count = 0;

  const put = (x: number, y: number, z: number, size: number, turn: number, tilt: number, kind: number, alpha: number, a = 0, b = 0, light = 1) => {
    if (count >= MAX_BITS || alpha <= 0.004) return;
    rows[count].set([x, y, z, size, turn, tilt, kind, alpha, a, b, light, 0]);
    count += 1;
  };

  /** Petals fall in spring, leaves in autumn, snow in winter; a third of them in each room. */
  const falling = ({ t, z, drift, wind }: AirState) => {
    const last = farthestRoom(z);
    for (let i = 0; i < FALLING; i += 1) {
      const room = [0, 2, 3][i % 3];
      if (room < roomAt(z) || room > last) continue;
      const r = (k: number) => own(i, k);
      const speed = room === 3 ? 0.2 : room === 2 ? 0.24 : 0.15;
      const life = 3.1 / speed;
      const age = (t * (0.75 + 0.5 * r(4)) + r(0) * life) % life;
      const y = 3 - age * speed;
      const at = doorZ(room) - DEPTH + 0.2 + r(1) * (DEPTH - 0.35);
      if (at < z + NEAR_M || y < 0.02) continue;
      // The draught carries them round: out at one wall, in again at the other, unseen at both.
      const wide = 2.45;
      const across = fract((r(2) * 2 * wide + drift * (0.6 + 0.8 * r(5)) + age * 0.03) / (2 * wide)) * 2 * wide - wide;
      const x = across + Math.sin(age * (0.5 + r(3)) + r(5) * 7) * 0.2;
      const size = room === 3 ? 0.012 + 0.016 * r(6) : room === 2 ? 0.05 + 0.03 * r(6) : 0.022 + 0.014 * r(6);
      const flutter = 1 + Math.min(2, Math.abs(wind)) * 1.4;
      const alpha = Math.min(1, age * 1.5) * Math.min(1, y * 6) * clamp((at - z - NEAR_M) * 1.8, 0, 1) * clamp((2.55 - Math.abs(x)) * 5, 0, 1);
      put(x, y, at, size, age * (0.6 + r(7)) * flutter + r(8) * 7, Math.sin(age * (1 + r(8)) * flutter + r(9) * 7) * 1.35, room, alpha, r(6), r(9));
    }
  };

  const dragonflies = ({ t, z }: AirState) => {
    if (roomAt(z) > 1 || farthestRoom(z) < 1) return;
    for (let i = 0; i < DRAGONFLIES; i += 1) {
      const { at, turn } = dragonflyAt(i, t, number);
      put(at[0], at[1], at[2], 0.085, turn, 0.15 * Math.sin(t * 46 + i), KIND.dragonfly, clamp((at[2] - z - 0.9) * 1.6, 0, 1), own(i, 1), own(i, 2));
    }
  };

  /** A handful of the season and a cloud of gold flakes from the place that was touched. */
  const thrown = ({ t, z }: AirState) => {
    bursts = bursts.filter(({ born }) => t - born < BURST_S);
    for (const { at, face, room, born, seed } of bursts) {
      const age = t - born;
      for (let i = 0; i < BURST_PIECES; i += 1) {
        const r = (k: number) => number(seed * 37 + i * 7 + k);
        const gold = i % 2 === 0 || room === 1;
        const slow = (1 - Math.exp(-2.4 * age)) / 2.4;
        const out = 0.35 + 1.15 * r(0);
        const [side, up] = [(r(1) - 0.5) * 2.6, (r(2) - 0.25) * 1.9];
        const fall = gold ? 0.16 : room === 3 ? 0.2 : 0.26;
        const x = at[0] + face[0] * (0.03 + out * slow) + (1 - Math.abs(face[0])) * side * slow + Math.sin(age * 2 + r(3) * 7) * 0.03;
        const y = at[1] + (face[1] * out + up) * slow - fall * age * smooth(0, 1.2, age);
        const depth = at[2] + face[2] * (0.03 + out * slow) + (1 - Math.abs(face[2])) * side * slow;
        if (y < 0.02 || depth < z + 0.25) continue;
        const alpha = smooth(BURST_S, BURST_S - 1.6, age + r(4) * 0.8) * Math.min(1, age * 12);
        const size = gold ? 0.008 + 0.012 * r(5) : room === 3 ? 0.012 + 0.014 * r(5) : room === 2 ? 0.04 + 0.025 * r(5) : 0.02 + 0.013 * r(5);
        put(x, y, depth, size, age * (1 + 3 * r(6)) + r(3) * 7, age * (3 + 6 * r(4)) + r(1) * 7, gold ? KIND.gold : room, alpha, r(5), r(6));
      }
    }
  };

  const lantern = (at: Vec3, eye: Vec3, size: number, t: number, alpha: number, a: number, b: number, light: number) =>
    put(eye[0] + at[0], at[1], at[2], size, Math.sin(t * 0.35 + a * 7) * 0.09, 0, KIND.lantern, alpha, a, b, light);

  /** Lanterns that rise over the sea of cloud, more of them the more the reader has read; and those the reader set free. */
  const sky = ({ t, z, eye, read, cranes }: AirState) => {
    freed = freed.filter(({ born }) => t - born < FREED_S);
    if (openingAt(ROOMS - 1, z) <= 0) return;
    const lit = Math.round(mix(FIRST_LANTERNS, LANTERNS, clamp(read, 0, 1)));
    for (let i = 0; i < lit; i += 1) {
      const r = (k: number) => own(FALLING + i, k);
      const far = 6 + r(0) * r(0) * 60;
      const age = (t + r(1) * LANTERN_S) % LANTERN_S;
      const at: Vec3 = [(r(2) * 2 - 1) * far * 0.9 + Math.sin(t * 0.12 + r(3) * 7) * 0.4, 1.44 + far * (-0.24 + (age / LANTERN_S) * 0.95), doorZ(ROOMS - 1) + far];
      lantern(at, eye, 0.3 + 0.06 * r(4), t, Math.min(1, age / 6) * Math.min(1, (LANTERN_S - age) / 8), r(6), r(7), 1);
    }
    for (const { at, born, seed } of freed) {
      const age = t - born;
      const r = (k: number) => number(seed * 53 + k);
      const rise = 0.34 * age + 0.5 * Math.exp(-age * 1.6) - 0.5;
      lantern([at[0] - eye[0] + Math.sin(age * 0.5 + r(1) * 7) * 0.25 * Math.min(1, age / 3), at[1] + rise, at[2] + age * 0.12], eye, 0.27 * smooth(0, 1.1, age), t, Math.min(1, age * 2.5) * Math.min(1, (FREED_S - age) / 8), r(2), r(3), 1 + 0.7 * Math.exp(-age * 0.9));
    }
    if (cranes < 0 || cranes > 1) return;
    for (let i = 0; i < FLOCK; i += 1) {
      // One leads, the others follow in two lines behind it.
      const line = Math.ceil(i / 2);
      const lane = i % 2 === 0 ? 1 : -1;
      const far = 21 + 0.5 * i;
      const x = mix(-0.95, 0.95, cranes) * far - line * 1.5;
      const y = 1.44 + far * (0.225 + 0.035 * Math.sin(cranes * 5)) + lane * line * 0.62 + 0.1 * Math.sin(t * 0.9 + i);
      const beat = Math.sin(t * 5.2 - i * 0.8) * 0.75 + 0.12;
      const alpha = Math.min(1, cranes * 12) * Math.min(1, (1 - cranes) * 12);
      for (const wing of [-1, 1]) put(eye[0] + x, y, doorZ(ROOMS - 1) + far + (wing > 0 ? 0.01 : 0), 0.62, 0.05, beat, KIND.wing, alpha, wing);
    }
  };

  return {
    write(out, state) {
      count = 0;
      falling(state);
      dragonflies(state);
      thrown(state);
      sky(state);
      const order = rows.slice(0, count).sort((a, b) => b[2] - a[2]);
      order.forEach((row, i) => out.set(row, i * BIT_STRIDE));
      return count;
    },
    burst(at, face, room, t) {
      made += 1;
      bursts = [...bursts.slice(1 - MAX_BURSTS), { at, face, room, born: t, seed: made }];
    },
    release(at, t) {
      made += 1;
      freed = [...freed.slice(1 - MAX_FREED), { at, born: t, seed: made }];
    },
  };
}
