// QA data of the December town. The town is watched, not played with: it has no scene windows and no
// interactions, so it fills none of the slots M1-M12 (the contract test asks them of the lasting themes only).

import type { ThemeBackdrops } from "../contrast-backdrops";
import type { MechanicRow } from "../mechanics";

export const mechanics: readonly MechanicRow[] = [];

/** The plain sky of one part of the day (XmasBackground.astro). The focus outline sits on its own halo, never on the art. */
const sky = (colours: readonly string[], halo: string): ThemeBackdrops => ({ page: colours, hero: colours, footer: colours, coverEdges: [halo] });

/** The pictures of the town are not listed: text over them stands on the skin's own opaque panels. */
export const backdrops: ThemeBackdrops | undefined = {
  ...sky(["#3a4a90", "#617dbb", "#2d2852"], "#1c1836"),
  when: {
    morning: sky(["#6cabe2", "#b4dcf5", "#dce9fa"], "#fffefa"),
    evening: sky(["#4a4590", "#d8709a", "#523f82"], "#231b40"),
  },
};
