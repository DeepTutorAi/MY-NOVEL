// Copies the Hizumi drafts into the site's content collections:
//
//   pnpm hizumi:sync
//
// The prose is copied exactly as drafted. Added: frontmatter, and one `::scene{...}` line at the start
// of every scene (from src/data/hizumi/scenes.ts), which src/plugins/hizumi-scenes.mjs turns into the
// scene's header and section. The drafts' `* * *` breaks are where scenes start, so a draft whose
// scene count no longer matches the data stops the sync instead of misplacing a header.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { HIZUMI_SCENES, type HizumiEntryId, type HizumiSceneMeta } from "../../data/hizumi/scenes";
import { measureBody } from "../reading-time-core.mjs";

const BREAK = /^\* \* \*\s*$/;
const TITLE = /^#\s+(บทนำ|บทที่\s*\d+|ตอนพิเศษ\s*\d+)\s+(.+?)\s*$/;

/** Act of each chapter, by chapter number (outline: Act I 1–3, II 4–5, III 6–9, IV 10–12). */
export const ACT_OF_CHAPTER = [0, 1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 4, 4] as const;

export interface DraftEntry {
  id: HizumiEntryId;
  kind: "chapters" | "extras";
  number: number;
  draft: string;
}

export const DRAFT_ENTRIES: readonly DraftEntry[] = [
  ...Array.from({ length: 13 }, (_, n) => ({
    id: `chapter-${String(n).padStart(2, "0")}` as HizumiEntryId,
    kind: "chapters" as const,
    number: n,
    draft: `chapter_${String(n).padStart(2, "0")}.md`,
  })),
  ...Array.from({ length: 3 }, (_, i) => ({
    id: `extra-${String(i + 1).padStart(2, "0")}` as HizumiEntryId,
    kind: "extras" as const,
    number: i + 1,
    draft: `extra_${String(i + 1).padStart(2, "0")}.md`,
  })),
];

/** A double quote cannot sit inside a directive attribute, so it becomes a typographic one. */
const attr = (value: string) => value.replaceAll('"', "”");

export function sceneDirective(scene: HizumiSceneMeta): string {
  const pairs: [string, string | number | undefined][] = [
    ["track", scene.track],
    ["day", scene.day],
    ["time", scene.time],
    ["place", scene.place],
    ["deck", scene.deck],
    ["frame", scene.frame],
    ["pov", scene.pov],
    ["dateLabel", scene.dateLabel],
  ];
  const body = pairs
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => `${key}="${attr(String(value))}"`)
    .join(" ");
  return `::scene{${body}}`;
}

export interface BuiltEntry {
  kicker: string;
  title: string;
  scenes: number;
  markdown: string;
}

/** Pure: draft text and its scene data in, the content file out. Throws when they disagree. */
export function buildEntry(entry: DraftEntry, raw: string, scenes: readonly HizumiSceneMeta[]): BuiltEntry {
  const lines = raw.replace(/^﻿/, "").replaceAll("\r\n", "\n").split("\n");
  const first = lines.findIndex((line) => line.trim() !== "");
  const heading = TITLE.exec(lines[first] ?? "");
  if (!heading) throw new Error(`${entry.draft}: the first line is not a "# บทที่ N ชื่อบท" heading`);
  const [, kicker, title] = heading;

  const chunks: string[][] = [[]];
  for (const line of lines.slice(first + 1)) {
    if (BREAK.test(line)) chunks.push([]);
    else chunks[chunks.length - 1].push(line);
  }
  const prose = chunks.map((chunk) => chunk.join("\n").replace(/^\n+|\n+$/g, ""));
  if (prose.length !== scenes.length) {
    throw new Error(`${entry.draft}: ${prose.length} scenes in the draft, ${scenes.length} in src/data/hizumi/scenes.ts`);
  }
  if (prose.some((text) => text.trim() === "")) throw new Error(`${entry.draft}: an empty scene`);

  const { readingMinutes, wordsThai } = measureBody(prose.join("\n\n"));
  const front = [
    "---",
    `number: ${entry.number}`,
    `kicker: ${JSON.stringify(kicker.replace(/\s+/g, " "))}`,
    `title: ${JSON.stringify(title)}`,
    ...(entry.kind === "chapters" ? [`act: ${ACT_OF_CHAPTER[entry.number]}`] : []),
    `scenes: ${scenes.length}`,
    `wordsThai: ${wordsThai}`,
    `readingMinutes: ${readingMinutes}`,
    "---",
  ];
  const body = prose.map((text, i) => `${sceneDirective(scenes[i])}\n\n${text}`).join("\n\n");
  return { kicker, title, scenes: scenes.length, markdown: `${front.join("\n")}\n\n${body}\n` };
}

function main(): void {
  const root = process.cwd();
  const drafts = join(root, "src/plan/hizumi/work/drafts");
  const out = join(root, "src/content/hizumi");
  for (const kind of ["chapters", "extras"] as const) {
    rmSync(join(out, kind), { recursive: true, force: true });
    mkdirSync(join(out, kind), { recursive: true });
  }
  for (const entry of DRAFT_ENTRIES) {
    const built = buildEntry(entry, readFileSync(join(drafts, entry.draft), "utf8"), HIZUMI_SCENES[entry.id]);
    const file = join(out, entry.kind, `${String(entry.number).padStart(2, "0")}.md`);
    writeFileSync(file, built.markdown, "utf8");
    console.log(`${entry.id}: ${built.kicker} ${built.title} (${built.scenes} scenes)`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
