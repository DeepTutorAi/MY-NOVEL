// Characters page: opens every card whose chapter the reader has finished (or all of them with the
// developer key), and marks the ones opened since the last visit as new.
import { hasActiveDevBypass } from "../_shared/dev-key";
import { finishedEarlier, type EarlierBooks } from "./callbacks-core";
import { KEYS, maxChapterDone, readDone } from "./progress-core";

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

export function setupCharacters(): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-person]"));
  const finished = maxChapterDone(readDone(store));
  let seen = -1;
  try {
    const raw = store?.getItem(KEYS.seenReveals);
    seen = raw === null || raw === undefined ? -1 : Number(raw);
  } catch {
    seen = -1;
  }

  const open = (bypass: boolean) => {
    for (const card of cards) {
      const after = Number(card.dataset.opensAfter);
      const isOpen = bypass || after < 0 || after <= finished;
      card.querySelector<HTMLElement>(".hz-person__open")!.hidden = !isOpen;
      card.querySelector<HTMLElement>(".hz-person__closed")!.hidden = isOpen;
      card.dataset.open = String(isOpen);
      const fresh = isOpen && after >= 0 && after > seen && !bypass;
      card.querySelector<HTMLElement>("[data-new]")!.hidden = !fresh;
    }
    try {
      store?.setItem(KEYS.seenReveals, String(Math.max(seen, finished)));
    } catch {
      // Restricted storage: the new marks show again next time.
    }
  };

  open(false);
  void hasActiveDevBypass(store, KEYS.bypass).then((bypass) => {
    if (bypass) open(true);
  });

  // People from the earlier books are named as such for a reader who finished that book.
  let earlier: EarlierBooks = { tsukinomi: false, kusabi: false };
  try {
    earlier = finishedEarlier((key) => store?.getItem(key) ?? null);
  } catch {
    // Unreadable storage: the lines stay hidden.
  }
  for (const line of document.querySelectorAll<HTMLElement>("[data-from]")) {
    line.hidden = !earlier[line.dataset.from as keyof EarlierBooks];
  }
}
