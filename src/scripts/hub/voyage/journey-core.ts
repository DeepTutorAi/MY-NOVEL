// Where the boat is (src/plan/hub/voyage-spec.md, section 2): it runs the same share of the canal as
// the reader has scrolled of the page. Pure.

/** Screens that get the canal; the others keep the drawn scene (firefly-scene.ts). */
export const CANAL_QUERY = "(min-width: 1024px) and (min-height: 600px) and (hover: hover) and (pointer: fine)";

/** Metres of canal between two marks. */
export const LEG_M = 24;

export type JourneySide = -1 | 0 | 1;

/** The marks along the canal and the bank of the house at each: the pier, the houses, the open water. */
export const MARKS: readonly JourneySide[] = [0, 1, -1, 0];

/** 0 at the pier, 1 level with the next mark, and so on; `range` is how far the page can scroll. */
export function journeyAt(scrollY: number, range: number): number {
  if (!(range > 0)) return 0;
  return (MARKS.length - 1) * Math.min(1, Math.max(0, scrollY / range));
}
