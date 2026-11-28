// Contents page: marks each chapter read, in progress or unread from the reader's own progress.
// The radio link on the drawing breaks once chapter 4 is finished, and the sea comes into the hull
// once chapter 12 is: both only after the reader has read them.
import { CHAPTER_IDS, readDone, readEntry } from "./progress-core";

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

export function setupContents(): void {
  const done = readDone(store);
  for (const id of CHAPTER_IDS) {
    const entry = readEntry(store, id);
    const state = done.includes(id) ? "done" : entry && entry.progress > 0.004 ? "reading" : "unread";
    document.querySelectorAll<HTMLElement>(`[data-chapter-id="${id}"]`).forEach((el) => {
      el.dataset.state = state;
      const label = el.querySelector<HTMLElement>("[data-state-label]");
      if (label) label.textContent = state === "done" ? "อ่านจบแล้ว" : state === "reading" ? `อ่านไป ${Math.round((entry?.progress ?? 0) * 100)}%` : "ยังไม่อ่าน";
    });
  }
  const drawing = document.querySelector<HTMLElement>("[data-hz-ga]");
  drawing?.classList.toggle("is-cut", done.includes("chapter-04"));
  drawing?.classList.toggle("is-flooded", done.includes("chapter-12"));
}
