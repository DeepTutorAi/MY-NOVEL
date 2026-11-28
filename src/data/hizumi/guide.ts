// What the reading guide may show on one chapter page (components/hizumi/ReadingGuide.astro). It is
// rendered into the page as JSON, so it is sealed with the page and never reaches a public script.
// The page script decides what is open for this reader: a name once its card is open on the
// characters page, a term from its first chapter.
import { NOVELS } from "../_novels";
import { HIZUMI_CHARACTERS, HIZUMI_PROTAGONIST_ID, type HizumiCharacter } from "./characters";
import { HIZUMI_GLOSSARY } from "./glossary";
import { HIZUMI_SCENES, type HizumiEntryId, type HizumiSceneMeta } from "./scenes";

/** The earlier books of the trilogy (kb/story_concept.md). */
export type EarlierNovel = "tsukinomi" | "kusabi";

/**
 * People the reader may already know from the earlier books (kb/characters/cast_biography.md):
 * Hina, Haruto's younger sister, from Tsukinomi; Ryoya and Nao, survivors of Kusabi.
 */
export const CROSSOVER: Readonly<Record<string, EarlierNovel>> = {
  "takahashi-hina": "tsukinomi",
  "arai-ryoya": "kusabi",
  "amamiya-nao": "kusabi",
};

export const earlierTitle = (slug: EarlierNovel): string => NOVELS.find((novel) => novel.slug === slug)?.titleTh ?? slug;

export interface GuideName {
  id: string;
  name: string;
  ja?: string;
  role: string;
  /** The first plain facts of the card, as the characters page shows them. */
  facts: string[];
  /** Words of the name as the prose writes them; a family name several people share is left out. */
  tokens: string[];
  /** The chapter whose end opens the card (the characters page's rule). */
  opensAfter: number;
  from?: EarlierNovel;
}

export interface GuideTerm {
  id: string;
  term: string;
  reading?: string;
  definition: string;
  firstChapter: number;
}

export interface GuideData {
  /** Chapter number; the extras count as 13, after the last chapter. */
  chapter: number;
  names: GuideName[];
  terms: GuideTerm[];
  /** Scene indexes lit only by the emergency lighting (the night of Day 4 into Day 5). */
  blackout: number[];
}

const MIN_TOKEN = 3;

/** Name words of each person; a word shared by two people (a family name) names neither. */
export function nameTokens(people: readonly Pick<HizumiCharacter, "id" | "nameTh">[]): Map<string, string[]> {
  const owners = new Map<string, Set<string>>();
  for (const person of people) {
    for (const word of person.nameTh.split(/\s+/)) {
      if ([...word].length < MIN_TOKEN) continue;
      owners.set(word, (owners.get(word) ?? new Set()).add(person.id));
    }
  }
  const tokens = new Map<string, string[]>();
  for (const person of people) {
    tokens.set(
      person.id,
      person.nameTh.split(/\s+/).filter((word) => owners.get(word)?.size === 1),
    );
  }
  return tokens;
}

/**
 * The ship is dark from the shattering of the atrium (chapter 7, scene 2) until dawn on Day 5: Track
 * A scenes of Day 4 from chapter 7 on, and of Day 5 before 05:30. Extra 1 follows Hina on board
 * through the same night.
 */
export function isBlackout(scene: Pick<HizumiSceneMeta, "track" | "day" | "time">, chapter: number, index: number): boolean {
  if (scene.track !== "a") return false;
  if (chapter === 7 && index < 1) return false;
  if (chapter < 7) return false;
  if (scene.day === 4) return true;
  return scene.day === 5 && (scene.time === undefined || scene.time < "05:30");
}

export function guideData(entryId: HizumiEntryId, chapter: number): GuideData {
  const tokens = nameTokens(HIZUMI_CHARACTERS);
  const names = HIZUMI_CHARACTERS.filter((person) => person.id !== HIZUMI_PROTAGONIST_ID && person.firstChapter < chapter).map(
    (person): GuideName => ({
      id: person.id,
      name: person.nameTh,
      ja: person.nameJa,
      role: person.role,
      facts: person.facts.slice(0, 2).map((fact) => `${fact.label} ${fact.value}`),
      tokens: tokens.get(person.id) ?? [],
      opensAfter: person.firstChapter,
      from: CROSSOVER[person.id],
    }),
  );
  const terms = HIZUMI_GLOSSARY.filter((term) => term.firstChapter <= chapter).map(
    (term): GuideTerm => ({ id: term.id, term: term.term, reading: term.reading, definition: term.definition, firstChapter: term.firstChapter }),
  );
  const blackout = HIZUMI_SCENES[entryId].flatMap((scene, index) => (isBlackout(scene, chapter, index) ? [index] : []));
  return { chapter, names: names.filter((name) => name.tokens.length > 0), terms, blackout };
}
