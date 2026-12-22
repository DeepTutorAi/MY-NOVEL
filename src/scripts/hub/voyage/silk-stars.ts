// The stars a reader can tie together (pure): the fixed catalogue, finding the star under the pointer, and the
// reader's own threads. A star is known by its place in the catalogue, whose places are shares of the window, so a
// figure keeps its shape and its stars on every screen.

import { clamp, hash } from "./silk-math";

const COLUMNS = 18;
const ROWS = 14;
/** The first stars of the catalogue are bright enough to be tied; the others only fill the sky. */
export const ANCHORS = COLUMNS * ROWS;
export const STARS = 1100;
export const STAR_STRIDE = 4;
export const MAX_THREADS = 24;
export const STARS_KEY = "piichan-novels:hub-stars";
/** The sky is this many windows high, and passes by this share of a window over the whole page. */
const SKY_HEIGHT = 1.75;
const SKY_TRAVEL = 0.62;

/** x, y (shares of the sky), brightness, colour of every star. */
export function starCatalogue(): Float32Array<ArrayBuffer> {
  const stars = new Float32Array(STARS * STAR_STRIDE);
  for (let i = 0; i < STARS; i += 1) {
    const anchor = i < ANCHORS;
    const x = anchor ? ((i % COLUMNS) + 0.12 + 0.76 * hash(i, 1)) / COLUMNS : hash(i, 1);
    const y = anchor ? (Math.floor(i / COLUMNS) + 0.12 + 0.76 * hash(i, 2)) / ROWS : hash(i, 2);
    stars.set([x, y, anchor ? 0.16 + 0.7 * hash(i, 3) ** 3 : hash(i, 3) ** 7 * 0.35, hash(i, 4)], i * STAR_STRIDE);
  }
  return stars;
}

export interface SkyView {
  w: number;
  h: number;
  /** How far down the page the reader is, 0..1. */
  down: number;
}

export const starPlace = (stars: Float32Array, i: number, { w, h, down }: SkyView) => ({
  x: stars[i * STAR_STRIDE] * w,
  y: (stars[i * STAR_STRIDE + 1] * SKY_HEIGHT - down * SKY_TRAVEL) * h,
});

/** The star that can be tied nearest to a place of the window within `reach` px, or -1; `skip` is never it. */
export function nearestStar(stars: Float32Array, view: SkyView, x: number, y: number, reach: number, skip = -1): number {
  let best = -1;
  let least = reach;
  for (let i = 0; i < ANCHORS; i += 1) {
    if (i === skip) continue;
    const at = starPlace(stars, i, view);
    const away = Math.hypot(at.x - x, at.y - y);
    if (away < least) [best, least] = [i, away];
  }
  return best;
}

export type Thread = readonly [number, number];

const isStar = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < ANCHORS;

/** What storage holds, as threads: anything that is not two different stars of the catalogue is left out. */
export function readThreads(text: string | null): Thread[] {
  if (!text) return [];
  let saved: unknown;
  try {
    saved = JSON.parse(text);
  } catch {
    // Not ours, or cut short: the sky starts empty.
    return [];
  }
  if (!Array.isArray(saved)) return [];
  const threads: Thread[] = [];
  for (const entry of saved) {
    if (threads.length === MAX_THREADS) break;
    if (!Array.isArray(entry) || entry.length !== 2) continue;
    const [a, b]: unknown[] = entry;
    if (isStar(a) && isStar(b) && a !== b && !joined(threads, a, b)) threads.push([a, b]);
  }
  return threads;
}

export const joined = (threads: readonly Thread[], a: number, b: number) => threads.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
const isTied = (threads: readonly Thread[], star: number) => threads.some((thread) => thread.includes(star));

export interface Sky {
  threads: readonly Thread[];
  /** The star the next thread starts from, or -1. */
  held: number;
}

/**
 * The reader clicked a star: the first one is held, the next one is tied to it and held in turn, so a figure
 * can go on. The held star again lets go; a star that already has threads, clicked by itself, gives them up.
 */
export function clickStar({ threads, held }: Sky, star: number): Sky {
  if (held === star) return { threads, held: -1 };
  if (held < 0) return isTied(threads, star) ? { threads: threads.filter((thread) => !thread.includes(star)), held: -1 } : { threads, held: star };
  if (joined(threads, held, star)) return { threads, held: star };
  // The oldest thread makes room for the newest.
  return { threads: [...threads.slice(-(MAX_THREADS - 1)), [held, star]], held: star };
}

/** How strongly a star answers a pointer at `away` px. */
export const starPull = (away: number, reach: number) => clamp(1 - away / reach) ** 0.7;
