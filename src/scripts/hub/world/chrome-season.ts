// The end of a season on an open page: once a minute, and whenever the page comes back into view, the
// season's mark on the root follows the clock, and a page still on a theme that has closed goes back to
// the reader's own choice.

import { seasonOpen, seasonRow, themeByKey } from "../theme-core.mjs";
import { listen, type Off } from "./chrome-dom";
import { choiceTheme, currentChoice, switchTheme } from "./chrome-switch";
import { activeThemeKey } from "./chrome-theme";
import type { PageModel } from "./types";

const TICK_MS = 60_000;

export function setupSeason(page: PageModel | null): Off {
  const check = () => {
    if (document.hidden) return;
    const now = Date.now();
    const mark = () => {
      document.documentElement.dataset.hubSeason = seasonRow(now)?.key ?? "";
    };
    const active = themeByKey(activeThemeKey());
    if (active && !seasonOpen(active, now)) switchTheme(choiceTheme(currentChoice(), now), null, page, mark);
    else mark();
  };
  const timer = window.setInterval(check, TICK_MS);
  const off = listen(document, "visibilitychange", check);
  check();
  return () => {
    window.clearInterval(timer);
    off();
  };
}
