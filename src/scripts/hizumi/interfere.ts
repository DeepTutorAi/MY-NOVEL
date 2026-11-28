// Titles marked .hz-interfere[data-resolve] resolve through interference once per load: two line
// gratings slide into phase (styles/hizumi/global.css). Skipped under reduced motion or with the
// console's motion switch off; the text is real and readable either way.
import { motionAllowed } from "./settings-core";

export function resolveTitles(root: ParentNode = document): void {
  let store: Storage | null = null;
  try {
    store = window.localStorage;
  } catch {
    store = null;
  }
  if (!motionAllowed(store, window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  for (const title of root.querySelectorAll<HTMLElement>(".hz-interfere[data-resolve]")) {
    title.classList.add("is-resolving");
    const done = () => title.classList.remove("is-resolving");
    title.addEventListener(
      "animationend",
      (event) => {
        if (event.target === title && event.pseudoElement === "" && event.animationName === "hz-phase") done();
      },
      { once: false },
    );
    window.setTimeout(done, 2400);
  }
}
