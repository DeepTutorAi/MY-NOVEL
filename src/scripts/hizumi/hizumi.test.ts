// Contract and unit tests of the Hizumi site: run with `pnpm hizumi:test`.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { HIZUMI_SCENES } from "../../data/hizumi/scenes";
import { backgroundFor } from "../../data/hizumi/backgrounds";
import { chapterMark, dayLanes, deckValue } from "../../data/hizumi/plan-drawing";
import { HIZUMI_CHARACTERS, HIZUMI_PROTAGONIST_ID } from "../../data/hizumi/characters";
import { RUNAWAY_START, rehypeHizumiScenes, runawayHours, runawayLabel, standingWavePath } from "../../plugins/hizumi-scenes.mjs";
import { DEV_BYPASS_KEYS } from "../_shared/dev-key";
import { openSealed, sealText } from "../_shared/seal-core.mjs";
import { dotRadius, screenDots } from "./halftone-core";
import { DRAFT_ENTRIES, buildEntry, sceneDirective } from "./sync-drafts";
import {
  EXTRA_SECRET_READS,
  addActiveSeconds,
  aftermathPrinted,
  extraGate,
  markDone,
  maxChapterDone,
  readDone,
  readSecretReads,
  secretThreshold,
  type Store,
} from "./progress-core";
import { deriveHizumiKey } from "./seal-core.mjs";
import { moireStrength } from "./backdrop-core";
import { beatFor } from "./audio-core";
import { readSwitch, readVolume, motionAllowed } from "./settings-core";
import { MODES, chladni } from "./cutscene/sand-core";
import {
  AFTERGLOW_SECONDS,
  COMMS_WORDS,
  IMPACT_WORDS,
  MAX_LIST_DEG,
  RECAP_AFTER_MS,
  afterglow,
  cutoffForDeck,
  daysAway,
  deckSpan,
  firstMatch,
  frameNumber,
  listAngle,
  mentionsAny,
  panForFrame,
  recapDue,
} from "./guide-core";
import { guideData, isBlackout, nameTokens } from "../../data/hizumi/guide";
import { finishedEarlier } from "./callbacks-core";
import { CHAPTER_UNITS as KUSABI_UNITS } from "../../data/kusabi/units";
import { chapterKey as kusabiChapterKey } from "../kusabi/progress-core";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");
const walk = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((entry) => {
    const path = `${dir}/${entry}`;
    return statSync(join(root, path)).isDirectory() ? walk(path) : [path];
  });

const memoryStore = (): Store & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) };
};

describe("drafts and scene data", () => {
  it("has one scene entry per scene of every draft, and the sync builds every entry", () => {
    for (const entry of DRAFT_ENTRIES) {
      const raw = read(`src/plan/hizumi/work/drafts/${entry.draft}`);
      const built = buildEntry(entry, raw, HIZUMI_SCENES[entry.id]);
      assert.equal(built.scenes, HIZUMI_SCENES[entry.id].length, entry.id);
      assert.equal((built.markdown.match(/^::scene\{/gm) ?? []).length, built.scenes, entry.id);
      assert.doesNotMatch(built.markdown, /^\* \* \*\s*$/m, `${entry.id} still has a raw break`);
    }
  });

  it("keeps the prose exactly as drafted", () => {
    const entry = DRAFT_ENTRIES.find((candidate) => candidate.id === "chapter-04")!;
    const raw = read(`src/plan/hizumi/work/drafts/${entry.draft}`).replaceAll("\r\n", "\n");
    const built = buildEntry(entry, raw, HIZUMI_SCENES[entry.id]);
    const prose = (text: string) => text.replace(/^---[\s\S]*?---/, "").replace(/^::scene\{.*\}$/gm, "").replace(/^# .*$/m, "").replace(/^\* \* \*\s*$/gm, "").replace(/\s+/g, "");
    assert.equal(prose(built.markdown), prose(raw));
  });

  it("refuses a draft whose scene count no longer matches", () => {
    const entry = DRAFT_ENTRIES[0];
    assert.throws(() => buildEntry(entry, "# บทนำ ชื่อ\n\nหนึ่ง\n\n* * *\n\nสอง\n", HIZUMI_SCENES[entry.id]), /scenes in the draft/);
  });

  it("writes a directive a stray quote cannot break", () => {
    assert.equal(sceneDirective({ track: "b", day: 3, place: 'ห้อง "สอง"' }), '::scene{track="b" day="3" place="ห้อง ”สอง”"}');
  });

  it("uses the agreed track per chapter and opens chapter 4's last mainland run on the ship", () => {
    const tracks = (id: keyof typeof HIZUMI_SCENES) => HIZUMI_SCENES[id].map((scene) => scene.track).join("");
    assert.equal(tracks("chapter-00"), "rrrrrr");
    assert.equal(tracks("chapter-02"), "bbbbbbbb");
    assert.equal(tracks("chapter-04"), "bbbbbbbaaaaaa");
    assert.equal(tracks("chapter-12"), "aaaabbbccc");
    assert.ok(HIZUMI_SCENES["extra-03"].every((scene) => scene.track === "r"));
  });
});

describe("the story clock", () => {
  it("starts the runaway on the evening of Day 2 and counts whole hours", () => {
    assert.equal(runawayHours(RUNAWAY_START.day, "17:59"), null);
    assert.equal(runawayHours(2, "18:00"), 0);
    assert.equal(runawayHours(3, "12:40"), 18);
    assert.equal(runawayHours(5, "06:00"), 60);
    assert.equal(runawayHours(undefined, "06:00"), null);
    assert.equal(runawayLabel(null), "CAL");
    assert.equal(runawayLabel(7), "T+07h");
  });

  it("wraps each scene in a section with its header, and marks chapter 4's call drop", () => {
    const marker = (track: string) => ({ type: "element", tagName: "div", properties: { className: ["hz-scene-mark"], dataTrack: track, dataDay: "3", dataTime: "12:00" }, children: [] });
    const p = (text: string) => ({ type: "element", tagName: "p", properties: {}, children: [{ type: "text", value: text }] });
    const tree = { type: "root", children: [marker("b"), p("หนึ่ง"), marker("b"), p("สอง"), marker("a"), p("สาม")] };
    rehypeHizumiScenes()(tree, { path: "C:/x/src/content/hizumi/chapters/04.md" });
    const sections = tree.children as unknown as { tagName: string; properties: Record<string, unknown>; children: { tagName: string }[] }[];
    assert.equal(sections.length, 3);
    assert.ok(sections.every((section) => section.tagName === "section"));
    // The break inside the mainland run gets the standing wave; the change of track gets its seam.
    assert.deepEqual(
      sections.map((section) => section.children.slice(0, 2).map((child) => child.tagName)),
      [["header", "p"], ["svg", "header"], ["header", "p"]],
    );
    assert.equal(sections[2].properties.dataSwitch, "b-a");
    assert.equal(sections[2].properties.dataSeam, "call-drop");
    assert.equal(sections[0].properties.dataRunaway, "18");
  });

  it("draws the scene divider as a standing wave that grows and bends with the story day", () => {
    const heights = (path: string) => [...path.matchAll(/[ML]([\d.]+) ([\d.-]+)/g)].map((match) => Number(match[2]));
    const reach = (day: number) => Math.max(...heights(standingWavePath(day)).map((y) => Math.abs(y - 8)));
    const day1 = heights(standingWavePath(1));
    const day5 = heights(standingWavePath(5));
    assert.equal(day1[0], 8);
    assert.equal(day1.at(-1), 8);
    assert.equal(day5.at(-1), 8);
    assert.ok(reach(1) < reach(3) && reach(3) < reach(5), "amplitude grows by day");
    assert.ok(day5.every((y) => y >= 0 && y <= 16), "stays inside the 16-unit box");
    // Day 1 is a clean sine (its loops mirror each other); by Day 5 the second harmonic has bent it.
    const mirror = (ys: number[]) => Math.max(...ys.map((y, i) => Math.abs(y - ys[ys.length - 1 - i])));
    assert.ok(mirror(day1) < 0.02);
    assert.ok(mirror(day5) > 0.5);
    assert.equal(standingWavePath(undefined), standingWavePath(1));
  });

  it("leaves files of other novels alone", () => {
    const tree = { type: "root", children: [{ type: "element", tagName: "div", properties: { className: ["hz-scene-mark"] }, children: [] }] };
    rehypeHizumiScenes()(tree, { path: "C:/x/src/content/kusabi/chapters/01.md" });
    assert.equal((tree.children[0] as { tagName: string }).tagName, "div");
  });
});

describe("progress rules", () => {
  it("opens the extras after chapter 12 and enough real reading, or with the developer key", () => {
    const reads = Array.from({ length: EXTRA_SECRET_READS }, (_, i) => `chapter-${String(i + 1).padStart(2, "0")}`);
    assert.equal(extraGate(["chapter-12"], reads, false).open, true);
    assert.equal(extraGate([], reads, false).open, false);
    assert.equal(extraGate(["chapter-12"], reads.slice(1), false).open, false);
    assert.equal(extraGate(["chapter-12"], ["chapter-00", ...reads.slice(1)], false).open, false, "the prologue does not count");
    assert.equal(extraGate([], [], true).open, true);
  });

  it("counts active seconds and crosses the threshold once", () => {
    const store = memoryStore();
    assert.equal(addActiveSeconds(store, "chapter-01", 200, 300), false);
    assert.equal(addActiveSeconds(store, "chapter-01", 150, 300), true);
    assert.equal(addActiveSeconds(store, "chapter-01", 150, 300), false);
    assert.deepEqual(readSecretReads(store), ["chapter-01"]);
  });

  it("keeps the threshold between five and fifteen minutes", () => {
    assert.equal(secretThreshold(5), 300);
    assert.equal(secretThreshold(40), 720);
    assert.equal(secretThreshold(120), 900);
  });

  it("marks an entry done once and finds the furthest chapter", () => {
    const store = memoryStore();
    assert.equal(markDone(store, "chapter-03"), true);
    assert.equal(markDone(store, "chapter-03"), false);
    markDone(store, "extra-01");
    assert.equal(maxChapterDone(readDone(store)), 3);
    assert.equal(aftermathPrinted(readDone(store), false), false);
    markDone(store, "chapter-12");
    assert.equal(aftermathPrinted(readDone(store), false), true);
  });

  it("reads settings with their defaults", () => {
    const store = memoryStore();
    assert.equal(readSwitch(store, "motion"), true);
    assert.equal(readSwitch(store, "sound"), false);
    store.setItem("hzm:settings:sound", "on");
    assert.equal(readSwitch(store, "sound"), true);
    assert.equal(readVolume(store), 0.4);
    store.setItem("hzm:settings:volume", "9");
    assert.equal(readVolume(store), 1);
    assert.equal(motionAllowed(store, true), false);
  });
});

describe("the page", () => {
  it("picks backgrounds by act, track and dawn", () => {
    assert.equal(backgroundFor({ track: "a", chapter: 1 }).id, "gala-atrium");
    assert.equal(backgroundFor({ track: "a", chapter: 7 }).grade, "warped");
    assert.equal(backgroundFor({ track: "a", chapter: 12, time: "03:00" }).grade, "night");
    assert.equal(backgroundFor({ track: "b", time: "21:10" }).grade, "evening");
    assert.equal(backgroundFor({ track: "r", chapter: 0 }).id, "harbour");
    assert.equal(backgroundFor({ track: "c", chapter: 12 }).id, "dawn-sea");
    // D14: any scene on board on Day 5 is the sea at dawn, dark before five.
    assert.deepEqual(backgroundFor({ track: "a", chapter: 11, day: 5, time: "00:30" }), { id: "dawn-sea", grade: "night" });
    assert.equal(backgroundFor({ track: "a", chapter: 11, day: 4 }).id, "deck2-corridor");
    assert.deepEqual(backgroundFor({ track: "a", extra: true, day: 5, time: "06:10" }), { id: "dawn-sea", grade: "plain" });
  });

  it("places chapters on the drawing", () => {
    assert.equal(deckValue("4–7"), 5.5);
    assert.equal(deckValue("2"), 2);
    assert.equal(chapterMark(2, HIZUMI_SCENES["chapter-02"]).lane, "shore");
    assert.equal(chapterMark(0, HIZUMI_SCENES["chapter-00"]).lane, "sea");
    assert.equal(chapterMark(10, HIZUMI_SCENES["chapter-10"]).lane, "ship");
    const lanes = dayLanes([{ number: 4, scenes: HIZUMI_SCENES["chapter-04"] }]);
    assert.deepEqual(lanes.shore[2], [4]);
  });

  it("prints darker dots for darker paper and sorts them top to bottom", () => {
    assert.ok(dotRadius(0, 5) > dotRadius(0.5, 5));
    assert.equal(dotRadius(1, 5), 0);
    const dots = screenDots(60, 40, 5, () => 0.3);
    assert.ok(dots.length > 50);
    assert.ok(dots.every((dot, i) => i === 0 || dots[i - 1].y <= dot.y));
  });

  it("thickens the moiré and the beat as the runaway goes on, never ashore", () => {
    assert.equal(moireStrength("b", 40), 0);
    assert.ok(moireStrength("a", 60) > moireStrength("a", 10));
    assert.equal(beatFor("r", 10), null);
    assert.ok((beatFor("a", 70) ?? 0) > (beatFor("a", null) ?? 0));
  });

  it("settles sand on still lines: the mode figure is zero on its diagonal", () => {
    for (const [n, m] of MODES) assert.ok(Math.abs(chladni(n, m, 0.3, 0.3)) < 1e-9);
  });
});

describe("the gate", () => {
  it("opens with the English title in any case and spacing, and not with anything else", async () => {
    const sealed = await sealText("<p>ข้อความ</p>", await deriveHizumiKey("Hizumi"));
    assert.equal(await openSealed(sealed, await deriveHizumiKey("  hIZUMI ")), "<p>ข้อความ</p>");
    await assert.rejects(openSealed(sealed, await deriveHizumiKey("Hizumi2")));
  });
});

describe("reading guide, immersive mode and the earlier books", () => {
  it("finds the first mention, with word edges only for Latin", () => {
    assert.deepEqual(firstMatch("เรย์กะมองทาคาเดะ แล้วทาคาเดะยิ้ม", ["ทาคาเดะ", "เรย์กะ"]), { index: 0, token: "เรย์กะ" });
    assert.equal(firstMatch("FRAME 40", ["FR"]), null);
    assert.deepEqual(firstMatch("ป้าย FR 40 ข้างประตู", ["FR"]), { index: 5, token: "FR" });
    assert.equal(firstMatch("ไม่มีชื่อ", ["อาราอิ"]), null);
  });

  it("reads decks and frames, and places the hum by them", () => {
    assert.deepEqual(deckSpan("4–7"), [4, 5, 6, 7]);
    assert.deepEqual(deckSpan("8"), [8]);
    assert.deepEqual(deckSpan(undefined), []);
    assert.equal(frameNumber("FR 40"), 40);
    assert.equal(frameNumber(undefined), null);
    assert.equal(panForFrame(0), -0.7);
    assert.equal(panForFrame(200), 0.7);
    assert.equal(panForFrame(null), 0);
    assert.ok(cutoffForDeck([2]) < cutoffForDeck([5]) && cutoffForDeck([5]) < cutoffForDeck([9]));
    assert.equal(cutoffForDeck([]), 2400);
  });

  it("lists the page only on board while the ship floods before dawn on Day 5", () => {
    assert.equal(listAngle("a", 4, 50), 0);
    assert.equal(listAngle("b", 5, 56), 0);
    assert.equal(listAngle("a", 5, 54), 1);
    assert.equal(listAngle("a", 5, 57), 2.5);
    assert.equal(listAngle("a", 5, 60), 0);
    assert.ok(listAngle("a", 5, 59) <= MAX_LIST_DEG);
  });

  it("lets the strip's glow fade like photoluminescent paint, and recaps after three days", () => {
    assert.equal(afterglow(1, 0), 1);
    assert.ok(Math.abs(afterglow(1, AFTERGLOW_SECONDS) - Math.exp(-1)) < 1e-9);
    const now = Date.UTC(2026, 10, 24);
    assert.equal(recapDue(now - RECAP_AFTER_MS + 1000, now), false);
    assert.equal(recapDue(now - RECAP_AFTER_MS, now), true);
    assert.equal(recapDue(undefined, now), false);
    assert.equal(daysAway(now - 5 * 24 * 3600 * 1000 - 10, now), 5);
    assert.ok(mentionsAny("เสียงโครมดังมาจากหัวเรือ", IMPACT_WORDS));
    assert.ok(mentionsAny("แล้วสายก็หลุด สายหลุดไปเลย", COMMS_WORDS));
  });

  it("names nobody by a family name two people share", () => {
    const tokens = nameTokens(HIZUMI_CHARACTERS);
    assert.deepEqual(tokens.get("shiraishi-shinji"), ["ชินจิ"]);
    assert.ok(!(tokens.get("morita-sota") ?? []).includes("โมริตะ"));
    assert.deepEqual(tokens.get("arai-ryoya"), ["อาราอิ", "เรียวยะ"]);
  });

  it("keeps the dark to the night of Day 4 into the Day 5 dawn, on board", () => {
    assert.equal(isBlackout({ track: "a", day: 4 }, 7, 0), false);
    assert.equal(isBlackout({ track: "a", day: 4 }, 7, 1), true);
    assert.equal(isBlackout({ track: "a", day: 4 }, 6, 11), false);
    assert.equal(isBlackout({ track: "b", day: 4, time: "23:30" }, 9, 7), false);
    assert.equal(isBlackout({ track: "a", day: 5, time: "03:00" }, 12, 0), true);
    assert.equal(isBlackout({ track: "a", day: 5, time: "06:05" }, 12, 1), false);
    assert.deepEqual(guideData("chapter-12", 12).blackout, [0]);
    assert.deepEqual(guideData("chapter-05", 5).blackout, []);
  });

  it("offers on a page only the people met before it and the terms it has reached", () => {
    const data = guideData("chapter-03", 3);
    assert.ok(data.names.every((name) => name.opensAfter < 3 && name.id !== HIZUMI_PROTAGONIST_ID));
    assert.ok(data.names.some((name) => name.id === "arai-ryoya" && name.from === "kusabi"));
    assert.ok(data.terms.every((term) => term.firstChapter <= 3));
    assert.ok(!data.terms.some((term) => term.id === "smr"));
    assert.equal(guideData("extra-01", 13).names.length, HIZUMI_CHARACTERS.length - 1);
  });

  it("greets a reader who finished Tsukinomi or Kusabi, from their own progress only", () => {
    const empty = finishedEarlier(() => null);
    assert.deepEqual(empty, { tsukinomi: false, kusabi: false });
    const tsukinomi = finishedEarlier((key) => (key === "tsukinomi:reading:chapters:done" ? "18" : null));
    assert.deepEqual(tsukinomi, { tsukinomi: true, kusabi: false });
    const last = KUSABI_UNITS.find((unit) => unit.number === 12);
    assert.ok(last);
    const record = JSON.stringify({ progress: 1, activeSeconds: 600, maxScrollPct: 1 });
    const kusabi = finishedEarlier((key) => (key === kusabiChapterKey(last.id) ? record : null));
    assert.deepEqual(kusabi, { tsukinomi: false, kusabi: true });
    assert.deepEqual(
      finishedEarlier(() => {
        throw new Error("blocked");
      }),
      { tsukinomi: false, kusabi: false },
    );
  });
});

describe("boundaries with the other novels", () => {
  it("never spells the title in shared code that also runs on Kusabi pages", () => {
    for (const path of [
      "src/components/_shared/ProfileStorageInterceptor.astro",
      "src/components/_shared/ReaderTypeHead.astro",
      "src/components/_shared/ReaderTypeControls.astro",
      "src/scripts/_shared/dev-key.ts",
      "src/scripts/_shared/reader-type.ts",
      "src/scripts/_shared/reader-type-core.ts",
    ]) {
      assert.doesNotMatch(read(path), /hizumi|歪み|ฮิซุมิ/i, path);
    }
    assert.ok((DEV_BYPASS_KEYS as readonly string[]).includes("hzm:extra-bypassed"));
  });

  it("uses none of the motifs other novels own (plan section 3.4)", () => {
    const files = [...walk("src/components/hizumi"), ...walk("src/scripts/hizumi"), ...walk("src/styles/hizumi"), ...walk("src/pages/hizumi"), ...walk("src/layouts/hizumi")].filter(
      (path) => !path.endsWith(".test.ts"),
    );
    const taken = /NO SIGNAL|scanline|porthole|cassette|caustic|sonar|split-flap|ม้วนที่/i;
    for (const path of files) assert.doesNotMatch(read(path), taken, path);
  });

  it("opens only the protagonist at first", () => {
    assert.equal(HIZUMI_CHARACTERS[0].id, HIZUMI_PROTAGONIST_ID);
    assert.ok(HIZUMI_CHARACTERS.every((person) => person.firstChapter >= 0 && person.firstChapter <= 12));
  });
});
