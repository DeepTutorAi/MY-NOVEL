// Which place is on the screen, and how one gives way to the next. The tour is the same for every reader; a page that
// opens near the end of a stay begins with the next place, so nobody is hurried on right after arriving.

import { slotAt, STAY_S, tourAt, type PlaceKey } from "./town-core";

/** One place melts into the next this slowly. */
export const MELT_S = 7;
/** A place is fetched this long before its turn. */
const AHEAD_S = 25;
/** A first stay shorter than this is given to the next place. */
const SHORTEST_S = 40;

export interface Scene {
  place: PlaceKey;
  over: { place: PlaceKey; mix: number } | null;
}

export interface Tour {
  /** The place a page that opens now begins with. */
  readonly first: PlaceKey;
  /** What to draw at a time; asks for places through `fetch` and shows them only once `ready` says so. */
  at(t: number): Scene;
}

export interface TourDeps {
  open(): readonly PlaceKey[];
  ready(place: PlaceKey): boolean;
  /** Starts fetching a place; called once per stay and place. */
  fetch(place: PlaceKey): void;
  /** Only these places are needed from now on. */
  settle(...places: PlaceKey[]): void;
}

export function createTour(start: number, deps: TourDeps): Tour {
  const left = (slotAt(start) + 1) * STAY_S - start;
  const firstSlot = slotAt(start) + (left < SHORTEST_S ? 1 : 0);
  const known = new Map<string, PlaceKey>();
  const placeOf = (slot: number): PlaceKey => {
    const open = deps.open();
    const name = `${slot} ${open.join()}`;
    let place = known.get(name);
    if (!place) {
      place = tourAt(slot, open);
      known.set(name, place);
    }
    return place;
  };
  const first = placeOf(firstSlot);
  let shown = first;
  let coming: { place: PlaceKey; since: number } | null = null;
  let asked: PlaceKey | null = null;

  return {
    first,
    at(t) {
      const slot = Math.max(firstSlot, slotAt(t));
      if (coming) {
        const mix = (t - coming.since) / MELT_S;
        if (mix < 1) return { place: coming.place, over: { place: shown, mix: Math.max(0, mix) } };
        shown = coming.place;
        coming = null;
        deps.settle(shown);
      }
      const next = t > (slot + 1) * STAY_S - AHEAD_S ? placeOf(slot + 1) : placeOf(slot);
      if (next !== shown && next !== asked) {
        asked = next;
        deps.fetch(next);
      }
      const due = placeOf(slot);
      if (due !== shown && deps.ready(due)) {
        coming = { place: due, since: t };
        asked = null;
        return { place: due, over: { place: shown, mix: 0 } };
      }
      return { place: shown, over: null };
    },
  };
}
