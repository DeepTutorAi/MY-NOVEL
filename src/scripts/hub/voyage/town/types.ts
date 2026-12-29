// What a place of the December town is made of, and what it may draw with.

import type { Paint } from "./paints";
import type { Moment, Person, PlaceKey, Post, Tram, Weather } from "./town-core";

/** Plate pixels: every picture is 560 wide and 307 high; at 1536 x 730 the reader sees columns 88-472 of rows 73-256. */
export const PLATE_W = 560;
export const PLATE_H = 307;

export interface PlaneSpec {
  /** Share of the camera's sway: near 0 far away, 1 in the middle distance, up to 1.9 right before the eye. */
  depth: number;
  /** Name of its picture in the art file; a plane without one carries only what moves. */
  picture?: string;
}

export interface SkySpec {
  /** Rows of the first and the last of the four sky tones; the horizon is the second. */
  top: number;
  horizon: number;
  /** The stretch of sky that sun and moon cross, from column to column, and the highest row they reach. */
  path: readonly [left: number, right: number, top: number];
  /** Shift of the shared cloud picture (720 wide), or null for none. */
  clouds: number | null;
}

export interface PlaceModule {
  /** Far to near, at most seven. Plane 0 is the sky; the first of these is plane 1. */
  planes: readonly PlaneSpec[];
  sky: SkySpec | null;
  /** Puts everything that moves on the planes for this moment. Called about fifteen times a second; keep no state in it. */
  live(stage: Stage): void;
}

export interface FigureOptions {
  /** Faces left instead of right. */
  flip?: boolean;
  /** "s" is 20 pixels for an adult, "m" is 32. */
  size?: "s" | "m";
  /** Seconds added to the clock of the pose, so two people do not move in step. */
  shift?: number;
  /** A fixed frame instead of the running loop. */
  frame?: number;
  /** Frames per second instead of the pose's own. */
  fps?: number;
  /** One or two tones darker, for someone away from the light. */
  shade?: 0 | 1 | 2;
}

/** Colour and strength of a halo. */
export interface Halo {
  x: number;
  y: number;
  r: number;
  strength: number;
  tint?: readonly [number, number, number];
}

export interface Stroll {
  /** Row their feet stand on. */
  y: number;
  from: number;
  to: number;
  /** Poses to choose from, for example "p1" or "kid"; each needs a walk. */
  who: readonly string[];
  size?: "s" | "m";
  /** Pixels per second. */
  pace?: number;
  /** Seconds between two people at the busiest hour. */
  every?: number;
  /** 0 to 1; the town's own bustle when left out. */
  busy?: number;
  seed?: number;
  shade?: 0 | 1 | 2;
}

export interface Stage {
  /** Seconds, the same for everybody. Motion is a function of this and nothing else. */
  readonly t: number;
  readonly m: Moment;
  readonly place: PlaceKey;
  readonly weather: Weather;
  /** 0 in daylight, 1 in the dark. */
  readonly dark: number;
  readonly tram: Tram | null;
  /** 0 to 1. */
  readonly crowd: number;
  /** Points and numbers the painter stored with the art. */
  readonly data: Record<string, unknown>;

  /** What this person is doing here now; null when they are somewhere else. */
  here(who: Person): Post | null;
  /** True while a lamp circuit is lit. */
  lit(circuit: number): boolean;
  /** Switches one of the place's own circuits, 0 to 8 (circuits 211 to 219). */
  local(n: number, on: boolean): void;
  /** Lamps lit so far by the lamplighter, with fractions while he walks; null when he is not here. */
  lampRound(): number | null;
  /** Splits time into stretches of `seconds`; gives the number of this one, how far it has got (0 to 1) and a random number of its own. */
  beat(seconds: number, seed?: number): { n: number; f: number; r: number };

  box(plane: number, x: number, y: number, w: number, h: number, paint: Paint, thin?: boolean): void;
  /** A thing from the place's own sheet. */
  prop(plane: number, name: string, x: number, y: number, flip?: boolean, shade?: 0 | 1 | 2): void;
  /** A figure; x and y are the point where it stands. Pose names are "walk", "sit" and so on. */
  figure(plane: number, who: string, pose: string, x: number, y: number, options?: FigureOptions): void;
  /** Passers-by who come and go by themselves. */
  stroll(plane: number, options: Stroll): void;
  flame(plane: number, x: number, y: number, w: number, h: number, strength?: number): void;
  /** A straight ray from a point: clock hands, a beam of light, a taut rope. Angle in radians, 0 to the right, growing clockwise. A thin one is a loose checker that lets the picture through. */
  ray(plane: number, x: number, y: number, options: { angle: number; length: number; from?: number; to?: number; paint: Paint; thin?: boolean }): void;
  smoke(plane: number, x: number, y: number, options?: { size?: number; pace?: number; inks?: readonly [Paint, Paint]; seed?: number; strength?: number }): void;
  /** Falling snow on this plane, as much as the weather gives; `share` scales it. Rows and columns limit where it falls. */
  snow(plane: number, options?: { share?: number; big?: number; left?: number; right?: number; top?: number; bottom?: number; seed?: number }): void;
  /** Soft specks close to the eye on this plane (snow out of focus). */
  specks(plane: number, count: number, kind?: "snow" | "ember"): void;
  halo(plane: number, halo: Halo): void;
  /** Moves a plane's picture sideways without end, for a view from something that drives. */
  scroll(plane: number, pixels: number): void;
  /** Turns a plane's rows from `line` down into water that mirrors what stands above it on this plane and the sky; ice mirrors without moving. */
  water(plane: number, line: number, options?: { gap?: number; left?: number; right?: number; ice?: boolean }): void;
  /** Rockets of the new year over the horizon; nothing on other nights. */
  fireworks(plane: number, options: { left: number; right: number; top: number; ground: number }): void;
  /** Parts lit by moving fire (only places whose art has them). */
  part(plane: number, name: string): void;
  /** Strength of the three fires, the lamp, the moon or sun and the open sky on those parts; `things` scales the last two for all but walls and ground. */
  light(fire: readonly [number, number, number], lamp: number, moon: number, sky: number, things?: number): void;
}
