// The drawing table of a place: a place module says what stands where, this turns it into lists the renderer draws.

import type { Frame, Poses } from "./art";
import { paintNumber, type Paint } from "./paints";
import {
  chance, CIRCUIT, circuitOn, CLIMB_S, crowd, darkness, lampWalk, momentAt, PEOPLE, rocketsAt, tramAt, weatherAt, whereIs, windPath,
  type Moment, type Person, type PlaceKey, type Post,
} from "./town-core";
import type { FigureOptions, Halo, Stage, Stroll } from "./types";

/** Planes with the sky. */
export const MAX_PLANES = 8;
export const MAX_HALOS = 6;
export const MAX_SPECKS = 24;
const PEOPLE_SHEET = 32;
const PROPS_SHEET = 33;
const FLAME = 34;
const RAY = 64;
/** Homes change their lamps by the minute; the circuits from here on may blink. */
const RESTLESS = CIRCUIT.twinkle;
const SLOW_S = 5;
const WARM = [1, 0.72, 0.4] as const;
/** A rocket climbs this long before it opens. */
const SHELLS: readonly (readonly [Paint, Paint])[] = [["amber", "cream"], ["red", "peach"], ["aqua", "mist"], ["pinkm", "white"], ["cream", "coral"], ["aqua", "amber"]];
const SHELL_LIGHT: Partial<Record<Paint, readonly [number, number, number]>> = { red: [1, 0.4, 0.4], aqua: [0.4, 0.95, 0.95], pinkm: [1, 0.6, 0.8] };

/** Instances of one plane, eight numbers each: box, then mode and three options. */
export class Bits {
  data = new Float32Array(8 * 128);
  count = 0;
  add(x: number, y: number, w: number, h: number, mode: number, u: number, v: number, option: number): void {
    if ((this.count + 1) * 8 > this.data.length) {
      const more = new Float32Array(this.data.length * 2);
      more.set(this.data);
      this.data = more;
    }
    this.data.set([x, y, w, h, mode, u, v, option], this.count * 8);
    this.count++;
  }
}

export interface Water {
  line: number;
  gap: number;
  left: number;
  right: number;
  ice: boolean;
}

type Rect = readonly [x: number, y: number, w: number, h: number];
/** Rectangle in the parts picture, its place on the plate, and whether it is a wall (coarser steps of light). */
export type Part = readonly [x: number, y: number, w: number, h: number, px: number, py: number, wall: 0 | 1];

export interface Sheets {
  poses: Poses;
  props: Record<string, Rect>;
  parts: Record<string, Part>;
  data: Record<string, unknown>;
}

export class PlaceStage implements Stage {
  t = 0;
  m: Moment = momentAt(0);
  weather = { snow: 0 };
  dark = 0;
  tram: Stage["tram"] = null;
  crowd = 0;
  readonly bits = Array.from({ length: MAX_PLANES }, () => new Bits());
  readonly parts = Array.from({ length: MAX_PLANES }, () => new Bits());
  readonly waters: (Water | null)[] = Array.from({ length: MAX_PLANES }, () => null);
  readonly shifts = new Float64Array(MAX_PLANES);
  readonly halos: (Halo & { plane: number })[] = [];
  /** x, y, radius, strength, kind (0 snow, 1 ember), plane */
  readonly spots: [number, number, number, number, number, number][] = [];
  readonly circuits = new Uint8Array(256);
  fire: readonly number[] = [0, 0, 0, 0];
  cold: readonly number[] = [1, 1, 1];
  private posts = new Map<Person, Post>();
  private slowAt = -1;

  constructor(
    readonly place: PlaceKey,
    private readonly sheets: Sheets,
  ) {}

  get data(): Record<string, unknown> {
    return this.sheets.data;
  }

  /** Clears the table for a moment. */
  begin(m: Moment): void {
    this.t = m.t;
    this.m = m;
    this.dark = darkness(m.hour);
    this.weather = weatherAt(m);
    this.tram = tramAt(m);
    this.crowd = crowd(m);
    this.posts.clear();
    for (const who of PEOPLE) {
      const post = whereIs(who, m);
      if (post.place === this.place) this.posts.set(who, post);
    }
    for (const list of this.bits) list.count = 0;
    for (const list of this.parts) list.count = 0;
    this.waters.fill(null);
    this.shifts.fill(0);
    this.halos.length = 0;
    this.spots.length = 0;
    const slow = Math.floor(m.t / SLOW_S);
    const from = slow === this.slowAt ? RESTLESS : 0;
    this.slowAt = slow;
    for (let id = from; id < 256; id++) this.circuits[id] = circuitOn(id, m, this.place) ? 255 : 0;
    for (let n = 0; n < 9; n++) this.circuits[CIRCUIT.local + n] = 0;
  }

  here(who: Person): Post | null {
    return this.posts.get(who) ?? null;
  }
  lit(circuit: number): boolean {
    return this.circuits[circuit] > 0;
  }
  local(n: number, on: boolean): void {
    this.circuits[CIRCUIT.local + n] = on ? 255 : 0;
  }
  lampRound(): number | null {
    return lampWalk(this.place, this.m);
  }
  beat(seconds: number, seed = 0): { n: number; f: number; r: number } {
    const at = this.t / seconds + chance(seed, 17);
    const n = Math.floor(at);
    return { n, f: at - n, r: chance(n, seed, 18) };
  }

  box(plane: number, x: number, y: number, w: number, h: number, paint: Paint, thin = false): void {
    this.bits[plane].add(x, y, w, h, paintNumber(paint), 0, 0, thin ? 1 : 0);
  }
  prop(plane: number, name: string, x: number, y: number, flip = false, shade = 0): void {
    const at = this.sheets.props[name];
    if (at) this.bits[plane].add(x, y, at[2], at[3], PROPS_SHEET, at[0], at[1], (flip ? 1 : 0) + shade * 2);
  }
  figure(plane: number, who: string, pose: string, x: number, y: number, options: FigureOptions = {}): void {
    const { flip = false, size = "s", shift = 0, shade = 0 } = options;
    const found = this.sheets.poses[`${who}.${pose}`];
    const frames = found?.[size];
    if (!found || !frames?.length) return this.stand(plane, x, y, size);
    const n = options.frame ?? Math.floor((this.t + shift) * (options.fps ?? found.fps));
    const [u, v, w, h, ax, ay]: Frame = frames[((n % frames.length) + frames.length) % frames.length];
    this.bits[plane].add(Math.round(x) - (flip ? w - 1 - ax : ax), Math.round(y) - ay, w, h, PEOPLE_SHEET, u, v, (flip ? 1 : 0) + shade * 2);
  }
  /** Stands in for a figure whose drawing is missing. */
  private stand(plane: number, x: number, y: number, size: "s" | "m"): void {
    const h = size === "s" ? 20 : 32;
    this.box(plane, x - h / 8, y - h, h / 4, h, "plum");
  }
  stroll(plane: number, options: Stroll): void {
    const { y, from, to, who, size = "s", every = 9, seed = 1, shade } = options;
    const pace = options.pace ?? (size === "s" ? 9 : 15);
    const busy = options.busy ?? this.crowd;
    const length = to - from;
    for (let n = Math.floor((this.t - (length / pace) * 1.2) / every) - 1; n <= this.t / every; n++) {
      if (chance(n, seed, 1) > busy) continue;
      const speed = pace * (0.86 + 0.28 * chance(n, seed, 3));
      const gone = (this.t - (n + 0.8 * chance(n, seed, 2)) * every) * speed;
      if (gone < 0 || gone > length) continue;
      const right = chance(n, seed, 4) < 0.5;
      const one = who[Math.floor(chance(n, seed, 5) * who.length)];
      this.figure(plane, one, "walk", right ? from + gone : to - gone, y, { flip: !right, size, shade, shift: n, fps: (6 * speed) / (size === "s" ? 15 : 24) });
    }
  }
  flame(plane: number, x: number, y: number, w: number, h: number, strength = 1): void {
    if (strength > 0) this.bits[plane].add(x - w / 2, y - h, w, h, FLAME, chance(x, y) * 40, strength, 0);
  }
  ray(plane: number, x: number, y: number, options: { angle: number; length: number; from?: number; to?: number; paint: Paint; thin?: boolean }): void {
    const { angle, length, from = 1, to = from, paint, thin = false } = options;
    const reach = Math.ceil(length + Math.max(from, to));
    this.bits[plane].add(x - reach, y - reach, reach * 2, reach * 2, RAY + paintNumber(paint), angle, Math.min(63, Math.round(from)) * 64 + Math.min(63, Math.round(to)), thin ? -length : length);
  }
  smoke(plane: number, x: number, y: number, options: { size?: number; pace?: number; inks?: readonly [Paint, Paint]; seed?: number; strength?: number } = {}): void {
    const { size = 4, pace = 0.12, inks = ["mist", "haze"], seed = x, strength = 1 } = options;
    for (let k = 0; k < 6; k++) {
      const a = (this.t * pace + k / 6 + chance(seed, 8)) % 1;
      if (a > 0.93 * strength) continue;
      const s = 1 + Math.floor(a * size);
      const sway = Math.sin(this.t * 0.6 + k * 2 + seed) * a * 2.5;
      this.box(plane, x + a * a * size * 3.2 + sway - s / 2, y - a * size * 4.4, s, s, a < 0.5 ? inks[0] : inks[1], a > 0.6);
    }
  }
  snow(plane: number, options: { share?: number; big?: number; left?: number; right?: number; top?: number; bottom?: number; seed?: number } = {}): void {
    const { share = 1, big = 0.22, left = 30, right = 530, top = 0, bottom = 306, seed = plane } = options;
    const wide = right - left;
    const high = bottom - top;
    const many = Math.round((wide * high * this.weather.snow * share) / 620);
    const blown = windPath(this.t);
    for (let k = 0; k < many; k++) {
      const large = chance(k, seed, 1) < big;
      const fall = (13 + 15 * chance(k, seed, 2)) * (large ? 1.3 : 1);
      const y = (this.t * fall + chance(k, seed, 3) * high) % high;
      const sway = Math.sin(this.t * 0.9 + k) * 2.5;
      const x = (((chance(k, seed, 4) * wide + blown * (large ? 1.2 : 0.9) + sway) % wide) + wide) % wide;
      const s = large ? 2 : 1;
      this.box(plane, left + x, top + y, s, s, large ? "white" : "mist");
    }
  }
  specks(plane: number, count: number, kind: "snow" | "ember" = "snow"): void {
    const many = kind === "snow" ? Math.round(count * Math.min(1, this.weather.snow * 1.6)) : count;
    for (let i = 0; i < many && this.spots.length < MAX_SPECKS; i++) {
      if (kind === "snow") {
        const y = 40 + ((this.t * (8 + (i % 4) * 3) + i * 71) % 260);
        const x = 60 + ((i * 97 + windPath(this.t) * 0.7) % 440) + Math.sin(this.t * 0.5 + i) * 7;
        this.spots.push([x, y, i % 3 === 0 ? 3 : 2.2, 0.42, 0, plane]);
      } else {
        const a = (this.t * (0.04 + 0.01 * (i % 3)) + i * 0.37) % 1;
        this.spots.push([110 + ((i * 53) % 210) + Math.sin(this.t * 0.7 + i * 2) * 9, 262 - a * 200, i % 3 ? 1.6 : 2.6, 0.5 * Math.sin(Math.PI * a), 1, plane]);
      }
    }
  }
  halo(plane: number, halo: Halo): void {
    if (halo.strength > 0 && this.halos.length < MAX_HALOS) this.halos.push({ tint: WARM, ...halo, plane });
  }
  scroll(plane: number, pixels: number): void {
    this.shifts[plane] = pixels;
  }
  water(plane: number, line: number, options: { gap?: number; left?: number; right?: number; ice?: boolean } = {}): void {
    this.waters[plane] = { line, gap: options.gap ?? 2, left: options.left ?? 0, right: options.right ?? 9999, ice: options.ice ?? false };
  }
  fireworks(plane: number, { left, right, top, ground }: { left: number; right: number; top: number; ground: number }): void {
    for (const { n, age } of rocketsAt(this.m)) {
      const x = left + chance(n, 82) * (right - left);
      const y = top + chance(n, 83) * (ground - top) * 0.5;
      const [near, far] = SHELLS[Math.floor(chance(n, 84) * SHELLS.length)];
      if (age < CLIMB_S) {
        const up = 1 - (1 - age / CLIMB_S) ** 2;
        for (let k = 0; k < 6; k++) this.box(plane, x + Math.sin(k + n) * 0.6, ground + (y - ground) * up + k * 2, 1, 2, k < 2 ? "white" : "amber", k > 2);
        continue;
      }
      const a = (age - CLIMB_S) / 3.2;
      if (a > 1) continue;
      this.shell(plane, x, y, a, n, near, far);
    }
  }
  /** One rocket opening: rays of sparks that slow down, bend under their weight, glitter and go out. */
  private shell(plane: number, x: number, y: number, a: number, n: number, near: Paint, far: Paint): void {
    const wide = 20 + 24 * chance(n, 85);
    const rays = 20 + Math.floor(chance(n, 86) * 3) * 4;
    const willow = chance(n, 87) < 0.3;
    const glitter = Math.floor(this.t * 9);
    for (let k = 0; k < rays * 2; k++) {
      const outer = k < rays;
      const angle = ((k + (outer ? 0 : 0.5)) / rays) * Math.PI * 2;
      const size = wide * (outer ? 0.9 + 0.2 * chance(n, k) : 0.5);
      for (let tail = 0; tail < (willow ? 6 : 4); tail++) {
        const b = a - tail * 0.035;
        if (b < 0 || (a > 0.5 && chance(n * 97 + k, tail, glitter) < (a - 0.5) * 2.2)) continue;
        const open = 1 - (1 - Math.min(1, b * 1.15)) ** 3.2;
        const drop = b * b * (willow ? 34 : 15);
        const ink: Paint = a < 0.16 ? "white" : tail === 0 && a < 0.6 ? "white" : outer ? near : far;
        this.box(plane, x + Math.cos(angle) * size * open, y + Math.sin(angle) * size * open * 0.95 + drop, tail === 0 && a < 0.35 ? 2 : 1, tail === 0 && a < 0.35 ? 2 : 1, ink);
      }
    }
    if (a < 0.45) this.halo(plane, { x, y, r: Math.min(39, wide * 1.3), strength: 0.34 * (1 - a / 0.45), tint: SHELL_LIGHT[near] ?? WARM });
  }
  part(plane: number, name: string): void {
    const at = this.sheets.parts[name];
    if (at) this.parts[plane].add(at[4], at[5], at[2], at[3], at[0], at[1], at[6], 0);
  }
  light(fire: readonly [number, number, number], lamp: number, moon: number, sky: number, things = 1): void {
    this.fire = [...fire, lamp];
    this.cold = [moon, sky, things];
  }
}
