// The home page: where the reader left off, the line of the trilogy for a reader who finished an
// earlier book, and the stop-press control once the later edition can be printed (after chapter 12,
// or with the developer key).
import { hasActiveDevBypass } from "../_shared/dev-key";
import { finishedEarlier, type EarlierBooks } from "./callbacks-core";
import { KEYS, aftermathPrinted, readDone, readLast } from "./progress-core";

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

export function setupHome(): void {
  const resume = document.querySelector<HTMLAnchorElement>("[data-resume]");
  const resumeLabel = document.querySelector<HTMLElement>("[data-resume-label]");
  const last = readLast(store);
  if (resume && last && last.progress > 0.004 && last.progress < 0.985) {
    resume.href = `${last.path}?resume=1`;
    if (resumeLabel) resumeLabel.textContent = last.label;
    resume.hidden = false;
    document.querySelector<HTMLElement>("[data-start]")?.classList.remove("hz-btn--primary");
    resume.classList.add("hz-btn--primary");
  }

  const trilogy = document.querySelector<HTMLElement>("[data-hz-trilogy]");
  if (trilogy) {
    let earlier: EarlierBooks = { tsukinomi: false, kusabi: false };
    try {
      earlier = finishedEarlier((key) => store?.getItem(key) ?? null);
    } catch {
      // Unreadable storage: the line stays hidden.
    }
    trilogy.querySelectorAll<HTMLElement>("[data-book]").forEach((book) => {
      book.toggleAttribute("data-read", earlier[book.dataset.book as keyof EarlierBooks] === true);
    });
    trilogy.hidden = !(earlier.tsukinomi || earlier.kusabi);
  }

  const stop = document.querySelector<HTMLElement>("[data-stop-press-wrap]");
  if (!stop) return;
  const done = readDone(store);
  void hasActiveDevBypass(store, KEYS.bypass).then((bypass) => {
    stop.hidden = !aftermathPrinted(done, bypass);
  });
}
