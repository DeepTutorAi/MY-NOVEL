// The boat and the eye in it (pure): the canal's centre line, the glide that turns scrolling
// into drifting, and the matrices of the view and of its mirror in the water.

import { LEG_M } from "./journey-core";

export type Mat4 = Float32Array;
export type Vec3 = [x: number, y: number, z: number];

/** Eye height of a seated reader above the water, in metres. */
export const EYE_Y = 1.12;
/** Vertical field of view in radians. */
export const FOV_Y = (42 * Math.PI) / 180;
/** The mirrored pass sees a little more than the screen, so ripples can bend towards its edges. */
export const MIRROR_WIDEN = 1.16;

/** Centre line of the canal: a slow S, so the far end always turns out of sight. */
export function canalX(z: number): number {
  const s = -z;
  return 2.7 * Math.sin(s * 0.043) - 1.5 * Math.sin(s * 0.021 + 0.4) + 1.5 * Math.sin(0.4);
}

/** At a stop the boat has run this far past its mark, so a house has its moment just before. */
const RUN_AHEAD_M = 7;

/** z of the boat at a journey position. */
export function boatZ(position: number): number {
  const u = Math.min(1, Math.max(0, position));
  return -(position * LEG_M + RUN_AHEAD_M * u * u * (3 - 2 * u));
}

export interface Glide {
  /** Smoothed journey position, in legs. */
  position: number;
  /** Legs per second. */
  velocity: number;
}

const GLIDE_RATE = 3.6;
/** A jump across the page may not outrun this many legs per second. */
const GLIDE_MAX = 2.4;

/** One step of a critically damped spring towards the scroll target: the boat has weight. */
export function glide(state: Glide, target: number, dt: number): void {
  let left = Math.min(0.25, Math.max(0, dt));
  while (left > 0) {
    const h = Math.min(left, 1 / 120);
    left -= h;
    const pull = GLIDE_RATE * GLIDE_RATE * (target - state.position) - 2 * GLIDE_RATE * state.velocity;
    state.velocity = Math.min(GLIDE_MAX, Math.max(-GLIDE_MAX, state.velocity + pull * h));
    state.position += state.velocity * h;
  }
}

/** The reader looks slightly up, so the waterline lies a little below the middle of the screen. */
const PITCH = 0.062;

/**
 * How much further up to look so that the waterline stands at `y` (0 top, 1 bottom of the screen);
 * less than nothing looks down.
 */
export function liftFor(y: number): number {
  return Math.atan((2 * y - 1) * Math.tan(FOV_Y / 2)) - PITCH;
}

export interface EyeInput {
  position: number;
  /** Side of the attended house, eased: -1 left, 1 right. */
  lean: number;
  /** Metres the reader has paddled off the middle of the canal. */
  drift: number;
  /** Radians the head is raised, see `lift`. */
  lift: number;
  /** 0..1, how far the canal has opened at the landing. */
  open: number;
  t: number;
  /** Pointer, -1..1 from the centre, eased. */
  pointer: { x: number; y: number };
  /** Azimuth of the moon (radians from -z, positive to the right). */
  moonAzimuth: number;
  /** 0 holds the bob still for a composed frame. */
  bob: number;
}

export interface Eye {
  at: Vec3;
  yaw: number;
  pitch: number;
  roll: number;
}

export function eyeAt(input: EyeInput): Eye {
  const { t, pointer, bob } = input;
  const z = boatZ(input.position);
  const x = canalX(z) + input.drift + pointer.x * 0.16 + bob * 0.03 * Math.sin(t * 0.37);
  // Looks along the canal a little ahead, so bends open slowly.
  const ahead = Math.atan2(canalX(z - 20) - canalX(z), 20);
  const yaw = ahead * 0.62 * (1 - input.open) + input.moonAzimuth * 0.62 * input.open + input.lean * 0.075 + pointer.x * 0.02;
  return {
    at: [x, EYE_Y + bob * (0.022 * Math.sin(t * 0.81) + 0.012 * Math.sin(t * 1.37 + 1)) + pointer.y * -0.05, z],
    yaw,
    pitch: PITCH + input.lift + bob * 0.0026 * Math.sin(t * 0.69 + 0.8) - pointer.y * 0.01,
    roll: bob * 0.0042 * Math.sin(t * 0.53),
  };
}

/** Unit vectors of the eye: right, up and forward. */
export function eyeBasis(eye: Eye): { right: Vec3; up: Vec3; forward: Vec3 } {
  const cy = Math.cos(eye.yaw);
  const sy = Math.sin(eye.yaw);
  const cp = Math.cos(eye.pitch);
  const sp = Math.sin(eye.pitch);
  const forward: Vec3 = [sy * cp, sp, -cy * cp];
  const flat: Vec3 = [cy, 0, sy];
  const top: Vec3 = [-sy * sp, cp, cy * sp];
  const cr = Math.cos(eye.roll);
  const sr = Math.sin(eye.roll);
  const mix = (a: Vec3, b: Vec3, p: number, q: number): Vec3 => [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
  return { right: mix(flat, top, cr, sr), up: mix(flat, top, -sr, cr), forward };
}

const NEAR = 0.3;
const FAR = 900;

/**
 * View-projection matrix, column major. `mirror` views the scene from under the water plane, with
 * the picture kept upright: the point under a pixel's flat reflection lands on the same pixel.
 */
export function viewProjection(eye: Eye, aspect: number, mirror = false): Mat4 {
  const { right, up, forward } = eyeBasis(eye);
  const widen = mirror ? MIRROR_WIDEN : 1;
  const fy = 1 / (Math.tan(FOV_Y / 2) * widen);
  const fx = fy / aspect;
  const a = (FAR + NEAR) / (NEAR - FAR);
  const b = (2 * FAR * NEAR) / (NEAR - FAR);
  const flip = mirror ? -1 : 1;
  const dot = (v: Vec3) => v[0] * eye.at[0] + v[1] * eye.at[1] + v[2] * eye.at[2];
  const m = new Float32Array(16);
  for (let c = 0; c < 3; c += 1) {
    const s = c === 1 ? flip : 1;
    m[c * 4] = fx * right[c] * s;
    m[c * 4 + 1] = fy * up[c] * s;
    m[c * 4 + 2] = -a * forward[c] * s;
    m[c * 4 + 3] = forward[c] * s;
  }
  m[12] = -fx * dot(right);
  m[13] = -fy * dot(up);
  m[14] = a * dot(forward) + b;
  m[15] = -dot(forward);
  return m;
}

/** The view ray through a point of the screen (-1..1 on both axes, y up). */
function screenRay(eye: Eye, aspect: number, nx: number, ny: number): Vec3 {
  const { right, up, forward } = eyeBasis(eye);
  const ty = Math.tan(FOV_Y / 2);
  const v = [0, 1, 2].map((i) => forward[i] + right[i] * nx * ty * aspect + up[i] * ny * ty);
  const length = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / length, v[1] / length, v[2] / length];
}

/** Where a screen point meets the water, or null above the horizon or beyond `reach` metres. */
export function waterPoint(eye: Eye, aspect: number, nx: number, ny: number, reach: number): { x: number; z: number } | null {
  const ray = screenRay(eye, aspect, nx, ny);
  if (ray[1] > -1e-4) return null;
  const s = eye.at[1] / -ray[1];
  return s > reach ? null : { x: eye.at[0] + ray[0] * s, z: eye.at[2] + ray[2] * s };
}
