// Where each chapter sits on the contents page's drawing of the ship (plan 5.6). Pure, so it can be
// tested. A chapter's lane is its main track: the ship (placed at the deck where most of its ship
// scenes happen), the shore (the investigation in Tokyo), or the sea outside (the record).
import type { HizumiSceneMeta } from "./scenes";

export type Lane = "ship" | "shore" | "sea";

export interface ChapterMark {
  number: number;
  lane: Lane;
  /** Deck number on the ship lane; fractional for the four-deck atrium. */
  deck: number | null;
  /** Other tracks present, for the small side marks. */
  also: Lane[];
}

const laneOf = (track: HizumiSceneMeta["track"]): Lane => (track === "b" ? "shore" : track === "r" ? "sea" : "ship");

/** "4–7" → 5.5, "2" → 2, anything else → null. */
export function deckValue(deck: string | undefined): number | null {
  if (!deck) return null;
  const range = /^(\d+)\s*[–-]\s*(\d+)$/.exec(deck);
  if (range) return (Number(range[1]) + Number(range[2])) / 2;
  const single = /^(\d+)/.exec(deck);
  return single ? Number(single[1]) : null;
}

export function chapterMark(number: number, scenes: readonly HizumiSceneMeta[]): ChapterMark {
  const counts = new Map<Lane, number>();
  for (const scene of scenes) counts.set(laneOf(scene.track), (counts.get(laneOf(scene.track)) ?? 0) + 1);
  const lane = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "ship";
  const decks = new Map<number, number>();
  for (const scene of scenes) {
    if (laneOf(scene.track) !== "ship") continue;
    const deck = deckValue(scene.deck);
    if (deck !== null) decks.set(deck, (decks.get(deck) ?? 0) + 1);
  }
  const deck = lane === "ship" ? ([...decks.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 5) : null;
  const also = [...counts.keys()].filter((other) => other !== lane);
  return { number, lane, deck, also };
}

/** Days 1–5 by lane, for the phone timeline: which chapters have a scene that day on that lane. */
export function dayLanes(entries: { number: number; scenes: readonly HizumiSceneMeta[] }[]): Record<"ship" | "shore", number[][]> {
  const out = { ship: [[], [], [], [], []] as number[][], shore: [[], [], [], [], []] as number[][] };
  for (const { number, scenes } of entries) {
    for (const scene of scenes) {
      if (!scene.day) continue;
      const lane = scene.track === "b" ? "shore" : scene.track === "r" ? null : "ship";
      if (!lane) continue;
      const cell = out[lane][scene.day - 1];
      if (!cell.includes(number)) cell.push(number);
    }
  }
  return out;
}
