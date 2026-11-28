// Pure rules of the reading guide and the immersive mode (scripts/hizumi/guide.ts, immersion.ts),
// apart from the DOM so node:test can check them.

const DAY_MS = 24 * 60 * 60 * 1000;

/** A reader who comes back after this long gets a card saying where they stopped. */
export const RECAP_AFTER_MS = 3 * DAY_MS;

export function recapDue(savedAt: number | undefined, now: number): boolean {
  return typeof savedAt === "number" && Number.isFinite(savedAt) && now - savedAt >= RECAP_AFTER_MS;
}

export function daysAway(savedAt: number, now: number): number {
  return Math.max(0, Math.floor((now - savedAt) / DAY_MS));
}

const LATIN = /[A-Za-z0-9]/;

/**
 * The earliest place any token occurs in the text. A Latin token needs a non-letter on both sides
 * ("FR" is not inside "FRAME"); Thai is written without spaces between words, so a Thai token
 * matches where it stands.
 */
export function firstMatch(text: string, tokens: readonly string[]): { index: number; token: string } | null {
  let best: { index: number; token: string } | null = null;
  for (const token of tokens) {
    if (!token) continue;
    let from = 0;
    while (from <= text.length) {
      const index = text.indexOf(token, from);
      if (index < 0) break;
      const latin = LATIN.test(token[0]) || LATIN.test(token[token.length - 1]);
      const before = text[index - 1] ?? "";
      const after = text[index + token.length] ?? "";
      if (!latin || (!LATIN.test(before) && !LATIN.test(after))) {
        if (!best || index < best.index || (index === best.index && token.length > best.token.length)) best = { index, token };
        break;
      }
      from = index + 1;
    }
  }
  return best;
}

/** The decks a scene's deck label covers: "4–7" is the atrium, four decks high. */
export function deckSpan(deck: string | undefined): number[] {
  const match = /^(\d+)(?:\s*[–-]\s*(\d+))?$/.exec((deck ?? "").trim());
  if (!match) return [];
  const from = Number(match[1]);
  const to = match[2] ? Number(match[2]) : from;
  const span: number[] = [];
  for (let n = Math.min(from, to); n <= Math.max(from, to); n += 1) span.push(n);
  return span;
}

/** "FR 40" → 40. */
export function frameNumber(frame: string | undefined): number | null {
  const match = /FR\s*(\d+)/i.exec(frame ?? "");
  return match ? Number(match[1]) : null;
}

/** Hours of the runaway when Day 5 begins (it began on Day 2 at 18:00). */
const DAY5_HOURS = 54;
/** The ship goes down before dawn on Day 5; after 05:30 the survivors are in the boats. */
const SINKING_END_HOURS = 59.5;
export const MAX_LIST_DEG = 3.5;

/**
 * How far the page (its background, never the text) lists while the ship floods: on board, Day 5
 * before dawn, one degree at midnight and half a degree more each hour.
 */
export function listAngle(track: string, day: number | undefined, runaway: number | null): number {
  if (track !== "a" || day !== 5) return 0;
  if (runaway === null) return 1;
  if (runaway >= SINKING_END_HOURS) return 0;
  return Math.min(MAX_LIST_DEG, Math.max(1, 1 + (runaway - DAY5_HOURS) * 0.5));
}

/** Seconds for the strip's glow to fall to about a third once the light has passed (photoluminescence). */
export const AFTERGLOW_SECONDS = 9;

export function afterglow(charge: number, dt: number): number {
  return charge * Math.exp(-Math.max(0, dt) / AFTERGLOW_SECONDS);
}

/** Words of the prose that mark a hull impact, or a line or signal lost. */
export const IMPACT_WORDS = ["กระแทก", "สะเทือน", "โครม", "ตูม", "คลื่นซัด", "สั่นทั้งลำ", "สั่นไปทั้งลำ"] as const;
export const COMMS_WORDS = ["สายหลุด", "สายตัด", "สัญญาณขาด", "ติดต่อไม่ได้", "ไม่มีสัญญาณ", "วิทยุเงียบ", "สัญญาณหาย", "ตัดสัญญาณ"] as const;

export function mentionsAny(text: string, words: readonly string[]): boolean {
  return words.some((word) => text.includes(word));
}

/** A pulse for a hull impact, longer once the runaway has run past a day. */
export function impactPattern(runaway: number | null): number[] {
  return runaway !== null && runaway >= 24 ? [45, 70, 30] : [30];
}

/** Stereo position along the hull, aft on the left as on the contents drawing (FR 0 to FR 200). */
export function panForFrame(frame: number | null): number {
  if (frame === null) return 0;
  return Math.max(-0.7, Math.min(0.7, (frame / 200) * 1.4 - 0.7));
}

/** The lower the deck, the more steel between the reader and the hum, and the darker it sounds. */
export function cutoffForDeck(decks: readonly number[]): number {
  if (decks.length === 0) return 2400;
  const lowest = Math.min(...decks);
  return Math.round(Math.min(2400, Math.max(380, 380 + (lowest - 2) * 290)));
}
