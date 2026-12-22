// Numbers and places the page and the builder of the forms agree on (pure). Kept apart from silk-forms.ts, so
// the page loads the builder itself only where a worker cannot run.

import { clamp } from "./silk-math";

export const POINTS = 128;
export const LOCK = 64;
/** Locks on each side of the page. */
export const LOCKS = 32;
export const STRANDS = LOCK * LOCKS * 2;
/** Every lock's middle strand at this many places: what the page knows of where the silk is. */
export const GUIDE_POINTS = 32;

export const FORM_NAMES = ["curtain", "pool", "figures-1", "figures-2", "loom", "feathers", "koi"] as const;
export const FORM_COUNT = FORM_NAMES.length;

export interface FormLayout {
  w: number;
  h: number;
  /** Width of the free strip beside the cards. */
  gutter: number;
  /** Window y of the middle of the pool at the top of the page, and where the pool form belongs. */
  poolTop: number;
  pool: number;
}

export interface BuiltForm {
  /** STRANDS rows of POINTS texels: x, y, z, and light with the tone packed into it. */
  points: Float32Array<ArrayBuffer>;
  /** A texel per strand: tint from -1 violet to 1 ice, own light, how solid, weave. */
  traits: Float32Array<ArrayBuffer>;
  /** The middle strand of every lock at GUIDE_POINTS places: x and y. */
  guides: Float32Array<ArrayBuffer>;
}

/** Locks that fall straight down into the pool, in the first two forms. */
export const THREAD_LOCK = 28;

/** Middle and radius of the crescent, in px of its gutter: the page's halo stands there too. */
export const moonOf = ({ gutter: G, h: H }: Pick<FormLayout, "gutter" | "h">) => ({ x: G * 0.49, y: H * 0.315, r: Math.min(G * 0.36, H * 0.185) });

/** Shares of the window's height: where the cloth begins, and where it would end if it were finished. */
export const CLOTH = { top: 0.13, end: 0.572 } as const;
/** How much of a cloth is woven while nobody looks at its story. */
export const WOVEN = 0.87;

/** Edges of a cloth, measured from its side of the window. */
export const clothEdges = ({ w, gutter }: Pick<FormLayout, "w" | "gutter">) => {
  const width = Math.min(454, (w - 2 * gutter) * 0.42);
  const inner = gutter + (w - 2 * gutter) * 0.243 + width / 2;
  return { inner, outer: inner - width, width };
};

/** The footer keeps its height on every window, so the water behind it is measured from the bottom edge. */
export const fromBottom = (h: number, share: number) => h - 730 * (1 - share);
/** Window y of the shore at the end of the page, for fromBottom. */
export const SHORE = 352 / 730;

/** Light and tone travel in one number: steps of 8 for the tone, light below 8. */
export const packLight = (light: number, tone: number) => Math.round(8 + 7 * clamp(tone, -1, 1)) * 8 + clamp(light, 0, 7.9);
