// Reading backgrounds (plan D14). Images were made for this page role: quiet centre, edges carry
// the place (src/plan/hizumi/web-asset-results.md). Each is served as AVIF, WebP and JPG.

export const BACKGROUNDS = {
  "gala-atrium": "/assets/hizumi/images/web/bg-a-gala-atrium",
  "promenade-storm": "/assets/hizumi/images/web/bg-a-promenade-storm",
  "deck2-corridor": "/assets/hizumi/images/web/bg-a-deck2-corridor",
  "dawn-sea": "/assets/hizumi/images/web/bg-a-dawn-sea",
  office: "/assets/hizumi/images/web/bg-b-office",
  harbour: "/assets/hizumi/images/web/bg-r-harbour",
} as const;

export type BackgroundId = keyof typeof BACKGROUNDS;

/** How the image is graded under the column: "warped" is Act III's broken atrium. */
export type BackgroundGrade = "plain" | "warped" | "evening" | "night" | "muted";

export interface BackgroundChoice {
  id: BackgroundId;
  grade: BackgroundGrade;
}

export interface SceneContext {
  track: string;
  /** Chapter number 0–12; extras pass their own flag instead. */
  chapter?: number;
  /** Voyage day 1–5. */
  day?: number;
  /** "HH:MM" */
  time?: string;
  extra?: boolean;
}

const hourOf = (time?: string) => {
  const match = /^(\d{1,2}):/.exec(time ?? "");
  return match ? Number(match[1]) : null;
};

/**
 * Plan D14. Track A follows the acts: the gala atrium (chapters 1–3), the promenade in the storm
 * (4–5), the same atrium broken (6–9), the Deck 2 corridor (10–11), and any scene on Day 5 the sea at
 * dawn (dark before five). Track B is the office, darker in the evening. Record mode is the harbour
 * of the prologue, or a muted dawn after the voyage.
 */
export function backgroundFor(scene: SceneContext): BackgroundChoice {
  const hour = hourOf(scene.time);
  if (scene.track === "b") {
    return { id: "office", grade: hour !== null && (hour >= 18 || hour < 6) ? "evening" : "plain" };
  }
  if (scene.track === "r") {
    return scene.extra ? { id: "dawn-sea", grade: "muted" } : { id: "harbour", grade: "plain" };
  }
  if (scene.track === "c") return { id: "dawn-sea", grade: "plain" };
  if (scene.day === 5 || (scene.chapter ?? 0) >= 12) {
    return { id: "dawn-sea", grade: hour !== null && hour < 5 ? "night" : "plain" };
  }
  if (scene.extra) return { id: "deck2-corridor", grade: "plain" };
  const chapter = scene.chapter ?? 1;
  if (chapter >= 10) return { id: "deck2-corridor", grade: "plain" };
  if (chapter >= 6) return { id: "gala-atrium", grade: "warped" };
  if (chapter >= 4) return { id: "promenade-storm", grade: "plain" };
  return { id: "gala-atrium", grade: "plain" };
}

/** CSS image-set for a background path (already carrying the site's base path). */
export function imageSet(base: string): string {
  return `image-set(url("${base}.avif") type("image/avif"), url("${base}.webp") type("image/webp"), url("${base}.jpg") type("image/jpeg"))`;
}
