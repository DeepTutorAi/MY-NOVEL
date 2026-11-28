// Hizumi closes a trilogy: a reader who finished Tsukinomi or Kusabi meets some of those people
// again on the Shinonome, and Hizumi's pages say so (plan phase 2, P2c). Read-only: the other novels'
// own progress, through the same profile scoping as on their pages. Nothing is written, and nothing
// of this runs on their pages.
import { readProgress } from "../kusabi/progress-core";
import { SECRET_READS_KEY, TOTAL_CHAPTERS, chaptersDone, parseSecretReads } from "../tsukinomi/station-gates";

export type GetItem = (key: string) => string | null;

export interface EarlierBooks {
  tsukinomi: boolean;
  kusabi: boolean;
}

/** Kusabi's last main chapter and its epilogue: either one finished counts as the book read. */
const KUSABI_LAST_CHAPTERS = [12, 13];

export function finishedEarlier(getItem: GetItem): EarlierBooks {
  const safe: GetItem = (key) => {
    try {
      return getItem(key);
    } catch {
      return null;
    }
  };
  const tsukinomi = chaptersDone(safe, parseSecretReads(safe(SECRET_READS_KEY))) >= TOTAL_CHAPTERS;
  const kusabiChapters = readProgress(safe).chapters;
  const kusabi = KUSABI_LAST_CHAPTERS.some((number) => kusabiChapters.has(number));
  return { tsukinomi, kusabi };
}
