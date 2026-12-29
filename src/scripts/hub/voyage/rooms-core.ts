// The painted rooms (theme `fusuma`): four rooms in a row, the reader's way through them, and what a point of the
// screen shows. Metres: x right, y up, z onwards; the reader starts at z = 0. Pure.

export type Vec3 = [number, number, number];
export type Rgb = [number, number, number];
export type Season = 0 | 1 | 2 | 3;

export const ROOMS = 4;
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
/** Half the width of a room, height of its painted doors and of its ceiling, its depth, and how far the sliding doors lie behind the others. */
export const HALF = 2.6;
export const DOOR = 2.4;
export const CEILING = 3.2;
export const DEPTH = 5.2;
export const RECESS = 0.05;
/** Width of one door; four of them make a wall. */
export const PANEL = 1.3;
const FIRST_Z = 3.2;

/** CSS pixels a metre covers at a distance of one metre, in every window: a larger window shows more of the same view. */
export const FOCAL_CSS = 900;
export const EYE_M = 1.44;
/** Middle of the beam over the painted doors: at the top of the page the reader's name tag hangs on it. */
const BEAM_M = 2.465;
/** Height over the horizon, per metre of distance, of the middle of the mountain. */
const PEAK = 0.135;

export const doorZ = (room: number) => FIRST_Z + room * DEPTH;
/** Where the reader stands at the coming stories, and at the end of the page. */
const MID_Z = doorZ(2) - 2.45;
const END_Z = doorZ(3) - 2.15;

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ the way */

export interface PageShape {
  w: number;
  h: number;
  /** How far the page can scroll. */
  range: number;
  /** Middle of the window with the coming stories, and of the open strip between the last cards and the footer's boards, in the document. */
  mid: number;
  ground: number;
  /** Middle of the bar at the top of the page. */
  bar: number;
}

/** The place on the way for a scroll position: rooms pass evenly until the coming stories, then until the last doors. */
export function walkAt(scroll: number, { h, range, mid }: PageShape): number {
  const at = clamp(mid - h / 2, range * 0.3, range * 0.9);
  if (scroll <= at) return MID_Z * clamp(scroll / Math.max(1, at), 0, 1);
  return mix(MID_Z, END_Z, clamp((scroll - at) / Math.max(1, range - at), 0, 1));
}

/** How far the doors at the end of a room stand open for a reader at z, 0 to 1. The last ones open early, on the view. */
export function openingAt(room: number, z: number): number {
  const ahead = doorZ(room) - z;
  return room === ROOMS - 1 ? smooth(4.4, 2.6, ahead) : smooth(2.95, 1.75, ahead);
}

/** The room the reader is in: the first whose doors are still ahead. */
export function roomAt(z: number): Season {
  for (let room = 0; room < ROOMS; room += 1) if (doorZ(room) > z + 0.2) return room as Season;
  return (ROOMS - 1) as Season;
}

/** The last room in sight: every door before it stands open. */
export function farthestRoom(z: number): Season {
  let room = roomAt(z);
  while (room < ROOMS - 1 && openingAt(room, z) > 0) room = (room + 1) as Season;
  return room;
}

/** Which still picture shows this place: a room each, and the country behind the last doors once they stand half open. */
export function stillAt(z: number): 0 | 1 | 2 | 3 | 4 {
  return openingAt(ROOMS - 1, z) > 0.5 ? 4 : roomAt(z);
}

/* ------------------------------------------------------------------ the eye */

export interface View {
  eye: Vec3;
  /** Direction of the middle of the window: metres to the right and up for each metre ahead. */
  turn: [number, number];
  /** Window size and focal length in CSS pixels. */
  w: number;
  h: number;
  focal: number;
}

/** Where the reader looks: at the top of the page the beam runs behind the top bar, at its end the mountain stands over the footer. */
export function viewAt(z: number, page: PageShape, lean: { x: number; y: number }): View {
  const { w, h } = page;
  const over = (BEAM_M - EYE_M) / FIRST_Z - (h / 2 - page.bar) / FOCAL_CSS;
  const ground = clamp(page.ground - page.range, h * 0.3, h * 0.8);
  const out = PEAK - (h / 2 - ground) / FOCAL_CSS;
  const up = mix(over, out, smooth(doorZ(3) - 4.6, doorZ(3) - 2.2, z));
  return { eye: [lean.x * 0.1, EYE_M - lean.y * 0.03, z], turn: [0, up], w, h, focal: FOCAL_CSS };
}

/** Direction from the eye through a point of the window, one metre ahead. */
const rayAt = (view: View, x: number, y: number): Vec3 => [(x - view.w / 2) / view.focal + view.turn[0], (view.h / 2 - y) / view.focal + view.turn[1], 1];

/** Where a point in the rooms is in the window; null behind the reader. */
export function screenAt(view: View, at: Vec3): { x: number; y: number } | null {
  const d = at[2] - view.eye[2];
  if (d < 0.05) return null;
  return {
    x: view.w / 2 + ((at[0] - view.eye[0]) / d - view.turn[0]) * view.focal,
    y: view.h / 2 - ((at[1] - view.eye[1]) / d - view.turn[1]) * view.focal,
  };
}

export type Part = "wall" | "trim" | "floor" | "ceiling" | "sky";
export interface Hit {
  part: Part;
  room: Season;
  at: Vec3;
  /** Away from the surface, into the room. */
  face: Vec3;
}

/** What the window shows at a point. The sky lies far behind the last doors; its place is a stretch of the way there. */
export function hitAt(view: View, x: number, y: number): Hit {
  const ray = rayAt(view, x, y);
  const [ex, ey, ez] = view.eye;
  const on = (d: number): Vec3 => [ex + ray[0] * d, ey + ray[1] * d, ez + ray[2] * d];
  const toSide = ray[0] === 0 ? Infinity : (Math.sign(ray[0]) * HALF - ex) / ray[0];
  const toLevel = ray[1] < 0 ? -ey / ray[1] : ray[1] > 0 ? (CEILING - ey) / ray[1] : Infinity;
  const near = Math.min(toSide, toLevel);
  for (let room = roomAt(ez); room < ROOMS; room += 1) {
    const d = doorZ(room) - ez;
    if (d > near) break;
    const at = on(d);
    if (at[1] > DOOR || Math.abs(at[0]) >= openingAt(room, ez) * PANEL) return { part: at[1] > DOOR ? "trim" : "wall", room: room as Season, at, face: [0, 0, -1] };
  }
  const at = on(near);
  if (at[2] > doorZ(ROOMS - 1)) return { part: "sky", room: 3, at: on(doorZ(ROOMS - 1) - ez + 9), face: [0, 0, -1] };
  const room = clamp(Math.floor((at[2] - FIRST_Z + DEPTH) / DEPTH), 0, ROOMS - 1) as Season;
  if (toSide < toLevel) return { part: at[1] > DOOR ? "trim" : "wall", room, at, face: [-Math.sign(ray[0]), 0, 0] };
  return { part: ray[1] < 0 ? "floor" : "ceiling", room, at, face: [0, ray[1] < 0 ? 1 : -1, 0] };
}

/* ------------------------------------------------------------------ light */

/** The two paper lamps of a room, left and right of its doors. */
export const lampAt = (room: number, side: -1 | 1): Vec3 => [side * 2.22, 0.47, doorZ(room) - 1.75];

/** The candle in the reader's hand, under the pointer: it is held out towards the next doors, so that its light gathers on them. */
export function candleAt(view: View, x: number, y: number): Vec3 {
  const ahead = doorZ(roomAt(view.eye[2])) - view.eye[2];
  const reach = clamp(ahead - 0.95, 0.35, 2.25);
  const [dx, dy] = rayAt(view, x, y);
  return [clamp(view.eye[0] + dx * (reach + 0.35), -HALF + 0.3, HALF - 0.3), view.eye[1] + dy * (reach + 0.35), view.eye[2] + reach];
}

/** Flame of a lamp or a candle, about 1. */
export const flicker = (t: number, seed: number) => 1 + 0.035 * Math.sin(t * 7.3 + seed * 9) + 0.025 * Math.sin(t * 11.9 + seed * 23) + 0.03 * Math.sin(t * 2.7 + seed * 5);
