// Labels shared by the reader, the contents page and the home page. Acts follow the outline
// (src/plan/hizumi/work/outline): Act I chapters 1–3, II 4–5, III 6–9, IV 10–12.
import { HIZUMI_SCENES, type HizumiEntryId, type HizumiSceneMeta } from "./scenes";

export const ACT_LABELS = ["บทนำ", "องก์ที่ 1", "องก์ที่ 2", "องก์ที่ 3", "องก์ที่ 4"] as const;

/** The first chapter of each act opens with that act's cutscene. */
export const ACT_OPENERS: Record<number, 1 | 2 | 3 | 4> = { 1: 1, 4: 2, 6: 3, 10: 4 };

export const TRACK_LABELS: Record<HizumiSceneMeta["track"], string> = {
  a: "บนเรือ",
  b: "ฝั่ง · การสืบสวน",
  r: "บันทึก",
  c: "จุดนัดพบ",
};

export const chapterEntryId = (number: number) => `chapter-${String(number).padStart(2, "0")}` as HizumiEntryId;
export const extraEntryId = (number: number) => `extra-${String(number).padStart(2, "0")}` as HizumiEntryId;

export function scenesOf(id: HizumiEntryId): readonly HizumiSceneMeta[] {
  return HIZUMI_SCENES[id] ?? [];
}

/** "วันที่ 3" or "วันที่ 3–4"; empty when no scene has a day. */
export function dayRange(scenes: readonly HizumiSceneMeta[]): string {
  const days = scenes.map((scene) => scene.day).filter((day): day is NonNullable<typeof day> => typeof day === "number");
  if (days.length === 0) return "";
  const low = Math.min(...days);
  const high = Math.max(...days);
  return low === high ? `วันที่ ${low}` : `วันที่ ${low}–${high}`;
}

/** Tracks present in an entry, in first-appearance order. */
export function tracksOf(scenes: readonly HizumiSceneMeta[]): HizumiSceneMeta["track"][] {
  const seen: HizumiSceneMeta["track"][] = [];
  for (const scene of scenes) if (!seen.includes(scene.track)) seen.push(scene.track);
  return seen;
}
