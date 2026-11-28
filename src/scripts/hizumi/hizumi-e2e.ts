// End-to-end smoke check of the Hizumi pages in headless Chrome (puppeteer), run against a sealed
// production build: build with HIZUMI_SITE_PASSWORD set, serve dist, then run this with the same
// password. Not part of the unit test suite: it needs a running server.
//
//   node --import tsx src/scripts/hizumi/hizumi-e2e.ts [baseUrl] [--shots] [--only=<text>]
//
// baseUrl defaults to http://127.0.0.1:4472 (the dist-preview launch configuration). --shots also
// saves screenshots of every page at desktop and phone width to .qa/hizumi/ for a visual pass;
// --only runs just the checks whose name contains the text.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import puppeteer, { type Browser, type BrowserContext, type Page } from "puppeteer";
import { HIZUMI_CHARACTERS, HIZUMI_PROTAGONIST_ID } from "../../data/hizumi/characters";
import { HIZUMI_SCENES, type HizumiEntryId } from "../../data/hizumi/scenes";

type Status = "PASS" | "FAIL" | "SKIP";
interface Result {
  name: string;
  status: Status;
  detail: string;
}

const args = process.argv.slice(2);
const SHOTS = args.includes("--shots");
/** --only=<text> runs just the checks whose name contains the text. */
const ONLY = args.find((arg) => arg.startsWith("--only="))?.slice("--only=".length) ?? "";
const BASE = (() => {
  const raw = args.find((arg) => !arg.startsWith("--")) ?? "http://127.0.0.1:4472";
  return raw.endsWith("/") ? raw : `${raw}/`;
})();
const PASSWORD = process.env.HIZUMI_SITE_PASSWORD ?? "";
const SHOT_DIR = join(process.cwd(), ".qa", "hizumi");
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true };
const NAV_TIMEOUT = 60_000;
const CHAPTERS = Array.from({ length: 13 }, (_, n) => String(n).padStart(2, "0"));
const ACTS = [1, 2, 3, 4];
const HEADER_OF_TRACK: Record<string, string> = { a: ".hz-sign", c: ".hz-sign", b: ".hz-row", r: ".hz-record" };

const results: Result[] = [];
const pageErrors: string[] = [];

const url = (path: string) => new URL(path.replace(/^\//, ""), BASE).href;

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function check(name: string, run: () => Promise<string | void>): Promise<void> {
  if (ONLY && !name.includes(ONLY)) return;
  try {
    const detail = await run();
    results.push({ name, status: "PASS", detail: detail ?? "" });
  } catch (error) {
    results.push({ name, status: "FAIL", detail: error instanceof Error ? error.message : String(error) });
  }
}

interface PageOptions {
  viewport?: typeof DESKTOP | typeof PHONE;
  reducedMotion?: boolean;
  /** Unlock the gate first, so every page in this context opens at once. */
  unlocked?: boolean;
  /** Acts whose cutscene counts as already played today. */
  played?: number[];
}

async function openPage(browser: Browser, options: PageOptions = {}): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.setDefaultNavigationTimeout(NAV_TIMEOUT);
  page.on("pageerror", (error) => pageErrors.push(`${page.url()}: ${error instanceof Error ? error.message : String(error)}`));
  // tsx keeps function names through an injected __name helper, which does not exist in the page.
  await page.evaluateOnNewDocument("globalThis.__name = (fn) => fn;");
  await page.setViewport(options.viewport ?? DESKTOP);
  await page.emulateMediaFeatures([
    { name: "prefers-reduced-motion", value: options.reducedMotion ? "reduce" : "no-preference" },
  ]);
  if (options.unlocked || options.played?.length) await unlock(page);
  if (options.played?.length) {
    // Written from a Hizumi page so ProfileStorageInterceptor scopes the keys as the runner reads them.
    await page.evaluate((acts: number[]) => {
      const now = new Date().toISOString();
      for (const act of acts) localStorage.setItem(`hzm:cutscene:played:${act}`, now);
    }, options.played);
  }
  return { context, page };
}

/** Opens the gate with the password; the key it stores opens every later page of the context. */
async function unlock(page: Page): Promise<void> {
  await page.goto(url("hizumi/"), { waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-gate-input]", { visible: true });
  await page.type("[data-gate-input]", PASSWORD);
  await Promise.all([page.waitForSelector(".hz-hero", { timeout: 30_000 }), page.click("[data-gate-open]")]);
}

/** Loads a page that opens behind the gate and waits for its own markup. */
async function visit(page: Page, path: string, ready: string): Promise<void> {
  await page.goto(url(path), { waitUntil: "domcontentloaded" });
  await page.waitForSelector(ready, { timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits for the act cutscene to reach a state; on timeout the error says where it stopped. */
async function waitForCutscene(page: Page, state: "playing" | "finished", timeout = 15_000): Promise<void> {
  try {
    await page.waitForFunction(
      (wanted: string) => {
        const dialog = document.querySelector<HTMLDialogElement>("dialog.hz-cutscene");
        return dialog?.dataset.state === wanted && dialog.open === (wanted === "playing");
      },
      { timeout },
      state,
    );
  } catch {
    const seen = await page.evaluate(() => {
      const dialog = document.querySelector<HTMLDialogElement>("dialog.hz-cutscene");
      return `state ${dialog?.dataset.state ?? "none"}, open ${dialog?.open ?? false}, hidden ${document.hidden}, cover ${document.documentElement.classList.contains("hz-cutscene-pending")}`;
    });
    throw new Error(`cutscene did not reach "${state}" (${seen})`);
  }
}

async function overflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function checkGate(browser: Browser): Promise<void> {
  await check("gate: sealed page, wrong code refused, right code opens", async () => {
    const { context, page } = await openPage(browser);
    try {
      await page.goto(url("hizumi/chapters/01/"), { waitUntil: "domcontentloaded" });
      await page.waitForSelector("[data-gate-input]", { visible: true });
      const sealed = await page.evaluate(() => {
        const text = document.getElementById("hzm-sealed")?.textContent ?? "";
        return { length: text.length, thai: /[฀-๿]{40,}/.test(text), article: Boolean(document.querySelector("article")) };
      });
      assert(sealed.length > 1000, `sealed payload is ${sealed.length} characters`);
      assert(!sealed.thai && !sealed.article, "the gate page carries readable chapter text");
      await page.type("[data-gate-input]", "not-the-title");
      await page.click("[data-gate-open]");
      await page.waitForSelector("[data-gate-error]:not([hidden])", { timeout: 30_000 });
      await page.type("[data-gate-input]", PASSWORD);
      await Promise.all([page.waitForSelector("article.hz-chapter", { timeout: 30_000 }), page.click("[data-gate-open]")]);
      await page.goto(url("hizumi/characters/"), { waitUntil: "domcontentloaded" });
      await page.waitForSelector("[data-person]", { timeout: 30_000 });
      return `payload ${sealed.length} chars; the stored key opens the next page without the form`;
    } finally {
      await context.close();
    }
  });
}

async function checkHome(browser: Browser, viewport: typeof DESKTOP | typeof PHONE, label: string): Promise<void> {
  await check(`home ${label}: hero, launch edition prints, no sideways scroll`, async () => {
    const { context, page } = await openPage(browser, { viewport, unlocked: true });
    try {
      await visit(page, "hizumi/", ".hz-hero");
      const extra = await overflow(page);
      assert(extra <= 0, `page is ${extra}px wider than the viewport`);
      await page.evaluate(() => document.querySelector("section[data-press][data-edition='launch']")?.scrollIntoView());
      await page.waitForSelector("[data-plate].is-printed", { timeout: 20_000 });
      const state = await page.evaluate(() => ({
        plates: document.querySelectorAll("section[data-edition='launch'] [data-plate]").length,
        printed: document.querySelectorAll("section[data-edition='launch'] [data-plate].is-printed").length,
        stop: Boolean(document.querySelector("[data-stop-press]")),
        aftermath: Boolean(document.querySelector("template[data-press-template='aftermath']")),
      }));
      assert(state.stop && state.aftermath, "stop press or the aftermath template is missing");
      return `${state.printed}/${state.plates} plates printed`;
    } finally {
      await context.close();
    }
  });
}

async function checkContents(browser: Browser): Promise<void> {
  await check("contents: drawing and list reach all 13 chapters and the extras", async () => {
    const { context, page } = await openPage(browser, { unlocked: true });
    try {
      await visit(page, "hizumi/chapters/", "[data-hz-ga]");
      const state = await page.evaluate(() => ({
        marks: new Set([...document.querySelectorAll<HTMLElement>(".hz-ga__mark")].map((mark) => mark.dataset.chapterId)).size,
        links: new Set([...document.querySelectorAll<HTMLAnchorElement>(".hz-toc__link")].map((link) => link.pathname)).size,
        extra: Boolean(document.querySelector(".hz-toc__link[href$='/hizumi/extra/']")),
      }));
      assert(state.marks === 13, `${state.marks} chapter marks on the drawing`);
      assert(state.links >= 14 && state.extra, `${state.links} list links, extras ${state.extra}`);
      return `${state.marks} marks, ${state.links} list links`;
    } finally {
      await context.close();
    }
  });
}

async function checkScenes(browser: Browser): Promise<void> {
  await check("chapters 00-12: scene sections match the scene data", async () => {
    const { context, page } = await openPage(browser, { played: ACTS });
    try {
      let total = 0;
      for (const chapter of CHAPTERS) {
        const id = `chapter-${chapter}` as HizumiEntryId;
        await visit(page, `hizumi/chapters/${chapter}/`, "article.hz-chapter");
        const found = await page.evaluate((headers: Record<string, string>) => {
          return [...document.querySelectorAll<HTMLElement>("section.hz-scene")].map((section) => ({
            track: section.dataset.track ?? "",
            header: Boolean(section.querySelector(`:scope > header ${headers[section.dataset.track ?? ""] ?? ".missing"}, :scope > ${headers[section.dataset.track ?? ""] ?? ".missing"}`)),
            wave: Boolean(section.querySelector(":scope > svg.hz-wave")),
          }));
        }, HEADER_OF_TRACK);
        const expected = HIZUMI_SCENES[id];
        assert(found.length === expected.length, `${id}: ${found.length} sections, data has ${expected.length}`);
        expected.forEach((scene, index) => {
          assert(found[index]?.track === scene.track, `${id} scene ${index}: track ${found[index]?.track}, data ${scene.track}`);
          assert(found[index]?.header, `${id} scene ${index}: no ${HEADER_OF_TRACK[scene.track]} header`);
          // A break inside one track has the standing wave; the first scene and a change of track do not.
          const wave = index > 0 && expected[index - 1].track === scene.track;
          assert(found[index]?.wave === wave, `${id} scene ${index}: standing wave ${found[index]?.wave}, expected ${wave}`);
        });
        total += found.length;
      }
      return `${total} scenes in 13 chapters`;
    } finally {
      await context.close();
    }
  });
}

async function checkChapterParts(browser: Browser): Promise<void> {
  await check("chapter parts: clipping (01), call-drop seam (04), aftermath edition (12)", async () => {
    const { context, page } = await openPage(browser, { played: ACTS });
    try {
      await visit(page, "hizumi/chapters/01/", "article.hz-chapter");
      assert(await page.$(".hz-clip[data-press]"), "chapter 01 has no press clipping");
      await visit(page, "hizumi/chapters/04/", "article.hz-chapter");
      assert(await page.$("section.hz-scene[data-seam='call-drop']"), "chapter 04 has no call-drop seam");
      await visit(page, "hizumi/chapters/12/", "article.hz-chapter");
      const end = await page.evaluate(() => ({
        aftermath: Boolean(document.querySelector("section[data-press][data-edition='aftermath']")),
        next: [...document.querySelectorAll<HTMLAnchorElement>("a[rel='next'], .hz-nav a")].some((link) => link.pathname.endsWith("/hizumi/extra/")),
      }));
      assert(end.aftermath, "chapter 12 has no aftermath edition");
      assert(end.next, "chapter 12 does not lead to the extras");
      return "all three present";
    } finally {
      await context.close();
    }
  });
}

async function checkCutscene(browser: Browser): Promise<void> {
  await check("act 1 cutscene: plays once, skip returns to the chapter", async () => {
    const { context, page } = await openPage(browser, { unlocked: true });
    try {
      await visit(page, "hizumi/chapters/01/", "dialog.hz-cutscene");
      await waitForCutscene(page, "playing");
      await pause(600);
      await page.click("[data-cutscene-skip]");
      await waitForCutscene(page, "finished");
      const covered = await page.evaluate(() => document.documentElement.classList.contains("hz-cutscene-pending"));
      assert(!covered, "the cover stayed on after the cutscene");
      await visit(page, "hizumi/chapters/01/", "dialog.hz-cutscene");
      await pause(2_800);
      const again = await page.evaluate(() => document.querySelector<HTMLDialogElement>("dialog.hz-cutscene")?.open ?? false);
      assert(!again, "the cutscene played a second time on the same day");
      return "played once, closed by skip, not replayed";
    } finally {
      await context.close();
    }
  });
}

async function checkReducedMotion(browser: Browser): Promise<void> {
  await check("reduced motion: still cutscene card, no moving backdrop", async () => {
    const { context, page } = await openPage(browser, { unlocked: true, reducedMotion: true });
    try {
      await visit(page, "hizumi/chapters/04/", "dialog.hz-cutscene");
      await waitForCutscene(page, "playing");
      const mode = await page.evaluate(() => document.querySelector<HTMLDialogElement>("dialog.hz-cutscene")?.dataset.mode ?? "");
      assert(mode === "still", `cutscene mode is ${mode}, expected still`);
      await page.click("[data-cutscene-start]");
      await waitForCutscene(page, "finished");
      const frame = () => page.evaluate(() => document.querySelector<HTMLCanvasElement>("[data-hz-moire]")?.toDataURL() ?? "");
      const first = await frame();
      await pause(1_200);
      assert(first !== "" && first === (await frame()), "the backdrop canvas is missing or still moving");
      return "still card; start closes it; backdrop holds one frame";
    } finally {
      await context.close();
    }
  });
}

async function checkResume(browser: Browser): Promise<void> {
  await check("resume: reading position comes back on the home page", async () => {
    const { context, page } = await openPage(browser, { played: ACTS });
    try {
      await visit(page, "hizumi/chapters/02/", "article.hz-chapter");
      await page.evaluate(() => {
        const article = document.querySelector<HTMLElement>("article.hz-chapter");
        if (!article) return;
        const top = article.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, top + article.offsetHeight * 0.4);
      });
      await pause(2_500);
      await visit(page, "hizumi/", ".hz-hero");
      await page.waitForSelector("[data-resume]:not([hidden])", { timeout: 10_000 });
      const href = await page.$eval("[data-resume]", (link) => (link as HTMLAnchorElement).pathname + (link as HTMLAnchorElement).hash);
      assert(href.includes("/hizumi/chapters/02/"), `resume points at ${href}`);
      return href;
    } finally {
      await context.close();
    }
  });
}

async function checkCharacters(browser: Browser): Promise<void> {
  await check("characters: only the protagonist is open for a new reader", async () => {
    const { context, page } = await openPage(browser, { unlocked: true });
    try {
      await visit(page, "hizumi/characters/", "[data-person]");
      const state = await page.evaluate(() => {
        const people = [...document.querySelectorAll<HTMLElement>("[data-person]")];
        const open = people.filter((person) => !person.querySelector<HTMLElement>(".hz-person__open")?.hidden);
        return { total: people.length, open: open.map((person) => person.dataset.person ?? "") };
      });
      assert(state.total === HIZUMI_CHARACTERS.length, `${state.total} cards, data has ${HIZUMI_CHARACTERS.length}`);
      assert(state.open.length === 1 && state.open[0] === HIZUMI_PROTAGONIST_ID, `open cards: ${state.open.join(", ") || "none"}`);
      return `${state.total} cards, 1 open`;
    } finally {
      await context.close();
    }
  });
}

async function checkExtras(browser: Browser): Promise<void> {
  await check("extras: beacon page and locked entries for a new reader", async () => {
    const { context, page } = await openPage(browser, { unlocked: true });
    try {
      await visit(page, "hizumi/extra/", "[data-hz-beacon]");
      assert(await page.$("[data-dev-key]"), "no developer key form");
      await visit(page, "hizumi/extra/01/", "article.hz-chapter");
      const locked = await page.evaluate(() => {
        const notice = document.querySelector<HTMLElement>("[data-extra-locked]");
        const article = document.querySelector<HTMLElement>("article.hz-chapter");
        return { notice: Boolean(notice && !notice.hidden), height: article?.getBoundingClientRect().height ?? -1 };
      });
      assert(locked.notice, "extra 01 shows no locked notice");
      assert(locked.height === 0, `extra 01 text is visible (${locked.height}px)`);
      return "beacon shown, extra 01 locked";
    } finally {
      await context.close();
    }
  });
}

/** Writes keys from a Hizumi page, so the profile interceptor scopes them as the pages read them. */
async function seed(page: Page, entries: Record<string, string>): Promise<void> {
  await page.evaluate((pairs: Record<string, string>) => {
    for (const [key, value] of Object.entries(pairs)) localStorage.setItem(key, value);
  }, entries);
}

async function checkGuide(browser: Browser): Promise<void> {
  await check("guide: you-are-here card, name and term cards on first mention", async () => {
    const { context, page } = await openPage(browser, { played: ACTS });
    try {
      await seed(page, { "hzm:reading:done": JSON.stringify(["chapter-00", "chapter-01", "chapter-02"]) });
      await visit(page, "hizumi/chapters/03/", "article.hz-chapter");
      await page.waitForSelector(".hz-mention[data-kind='name']", { timeout: 10_000 });
      const dock = await page.evaluate(() => {
        const guide = document.querySelector<HTMLElement>("[data-hz-guide]");
        return { hidden: guide?.hidden ?? true, deck: document.querySelector("[data-hz-guide-deck]")?.textContent ?? "", time: document.querySelector("[data-hz-guide-time]")?.textContent ?? "" };
      });
      assert(!dock.hidden && dock.deck.length > 0 && dock.time.startsWith("วันที่ 2"), `dock: ${JSON.stringify(dock)}`);
      const counts = await page.evaluate(() => ({
        names: document.querySelectorAll(".hz-mention[data-kind='name']").length,
        terms: document.querySelectorAll(".hz-mention[data-kind='term']").length,
        late: document.querySelectorAll(".hz-mention[data-id='hayasaka-kenji']").length,
      }));
      assert(counts.names > 0 && counts.terms > 0, `mentions: ${JSON.stringify(counts)}`);
      assert(counts.late === 0, "a person first met in this chapter already has a card");
      await page.$eval(".hz-mention[data-kind='name']", (button) => (button as HTMLElement).scrollIntoView({ block: "center" }));
      await page.click(".hz-mention[data-kind='name']");
      const card = await page.evaluate(() => {
        const node = document.getElementById("hz-guide-card");
        return { shown: node ? !node.hidden : false, text: node?.textContent ?? "" };
      });
      assert(card.shown && card.text.length > 10, "the name card did not open");
      await page.keyboard.press("Escape");
      assert(await page.$eval("#hz-guide-card", (node) => (node as HTMLElement).hidden), "Escape did not close the card");
      return `${counts.names} names, ${counts.terms} terms; dock "${dock.deck}"`;
    } finally {
      await context.close();
    }
  });

  await check("guide: recap card for a reader back after five days", async () => {
    const { context, page } = await openPage(browser, { played: ACTS });
    try {
      const savedAt = Date.now() - 5 * 24 * 3600 * 1000;
      await seed(page, {
        "hzm:reading:entry:chapter-02": JSON.stringify({ progress: 0.4, blockIndex: 12, sceneIndex: 2, excerpt: "ทดสอบข้อความที่ค้าง", savedAt }),
      });
      await visit(page, "hizumi/chapters/02/", "article.hz-chapter");
      await page.waitForSelector("[data-hz-recap]:not([hidden])", { timeout: 10_000 });
      const text = await page.$eval("[data-hz-recap]", (node) => node.textContent ?? "");
      assert(text.includes("ห่างไป 5 วัน") && text.includes("ฉากที่ 3"), `recap reads: ${text.slice(0, 120)}`);
      await page.click("[data-hz-recap-go]");
      assert(await page.$eval("[data-hz-recap]", (node) => (node as HTMLElement).hidden), "the recap stayed open");
      return "shown, goes to the saved place";
    } finally {
      await context.close();
    }
  });
}

async function checkImmersion(browser: Browser): Promise<void> {
  await check("immersive: off under reduced motion", async () => {
    const { context, page } = await openPage(browser, { played: ACTS, reducedMotion: true });
    try {
      await visit(page, "hizumi/chapters/08/", "article.hz-chapter");
      const state = await page.evaluate(() => ({
        disabled: document.querySelector<HTMLInputElement>('input[data-hz-switch="immersive"]')?.disabled ?? false,
        dark: document.documentElement.classList.contains("hz-dark"),
      }));
      assert(state.disabled && !state.dark, `switch disabled ${state.disabled}, dark ${state.dark}`);
      return "switch disabled, no effects";
    } finally {
      await context.close();
    }
  });

  await check("immersive: lights out in the night of Day 4, the strip charges as the reader passes", async () => {
    const { context, page } = await openPage(browser, { played: ACTS });
    try {
      await seed(page, { "hzm:settings:immersive": "on" });
      await visit(page, "hizumi/chapters/08/", "article.hz-chapter");
      await page.evaluate(() => {
        const second = document.querySelectorAll<HTMLElement>("section.hz-scene")[1];
        window.scrollTo(0, second.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2);
      });
      await page.waitForFunction(() => document.documentElement.classList.contains("hz-dark"), { timeout: 10_000 });
      await pause(700);
      const lit = await page.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>("[data-hz-lll]");
        if (!canvas || canvas.hidden) return -1;
        const data = canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data;
        let bright = 0;
        for (let i = 3; data && i < data.length; i += 4) if (data[i] > 120) bright += 1;
        return bright;
      });
      assert(lit > 0, `strip pixels lit: ${lit}`);
      await visit(page, "hizumi/chapters/05/", "article.hz-chapter");
      await pause(400);
      const dayThree = await page.evaluate(() => document.documentElement.classList.contains("hz-dark"));
      assert(!dayThree, "chapter 5 went dark");
      return `${lit} lit pixels on the strip; chapter 5 stays lit`;
    } finally {
      await context.close();
    }
  });
}

async function checkCallbacks(browser: Browser): Promise<void> {
  await check("callbacks: a Tsukinomi reader is greeted, a new reader is not", async () => {
    const { context, page } = await openPage(browser, { unlocked: true });
    try {
      await visit(page, "hizumi/", ".hz-hero");
      assert(await page.$eval("[data-hz-trilogy]", (node) => (node as HTMLElement).hidden), "the trilogy line shows for a new reader");
      await seed(page, { "tsukinomi:reading:chapters:done": "18", "hzm:reading:done": JSON.stringify(["chapter-00", "chapter-01"]) });
      await visit(page, "hizumi/", ".hz-hero");
      const home = await page.evaluate(() => ({
        shown: !document.querySelector<HTMLElement>("[data-hz-trilogy]")?.hidden,
        read: document.querySelector("[data-hz-trilogy] [data-book='tsukinomi']")?.hasAttribute("data-read") ?? false,
        kusabi: document.querySelector("[data-hz-trilogy] [data-book='kusabi']")?.hasAttribute("data-read") ?? false,
      }));
      assert(home.shown && home.read && !home.kusabi, `home: ${JSON.stringify(home)}`);
      await visit(page, "hizumi/characters/", "[data-person]");
      const line = await page.evaluate(() => ({
        hina: !document.querySelector<HTMLElement>("[data-person='takahashi-hina'] [data-from]")?.hidden,
        nao: !document.querySelector<HTMLElement>("[data-person='amamiya-nao'] [data-from]")?.hidden,
      }));
      assert(line.hina && !line.nao, `characters: ${JSON.stringify(line)}`);
      return "trilogy line and Hina's card marked; Kusabi people not";
    } finally {
      await context.close();
    }
  });
}

const SHOT_PAGES: { name: string; path: string; ready: string; full: boolean }[] = [
  { name: "home", path: "hizumi/", ready: ".hz-hero", full: true },
  { name: "contents", path: "hizumi/chapters/", ready: "[data-hz-ga]", full: true },
  { name: "characters", path: "hizumi/characters/", ready: "[data-person]", full: true },
  { name: "extra", path: "hizumi/extra/", ready: "[data-hz-beacon]", full: true },
  { name: "extra-01", path: "hizumi/extra/01/", ready: "article.hz-chapter", full: true },
  ...CHAPTERS.map((chapter) => ({ name: `ch${chapter}`, path: `hizumi/chapters/${chapter}/`, ready: "article.hz-chapter", full: false })),
];

/** Saves the top of every page, the first header of each scene track, and the end of chapter 12. */
async function takeShots(browser: Browser): Promise<void> {
  mkdirSync(SHOT_DIR, { recursive: true });
  for (const [viewport, label] of [[DESKTOP, "desktop"], [PHONE, "phone"]] as const) {
    const gate = await openPage(browser, { viewport });
    try {
      await gate.page.goto(url("hizumi/"), { waitUntil: "load" });
      await gate.page.waitForSelector("[data-gate-input]", { visible: true });
      await pause(600);
      await gate.page.screenshot({ path: join(SHOT_DIR, `${label}-gate.png`) as `${string}.png` });
    } finally {
      await gate.context.close();
    }
    const { context, page } = await openPage(browser, { viewport, played: ACTS });
    try {
      for (const shot of SHOT_PAGES) {
        await visit(page, shot.path, shot.ready);
        if (shot.full) {
          // Walk down the page so lazy images load and every newspaper plate prints, as for a reader.
          const height = await page.evaluate(() => document.documentElement.scrollHeight);
          for (let y = 0; y < height; y += viewport.height * 0.8) {
            await page.evaluate((top: number) => window.scrollTo(0, top), y);
            await pause(450);
          }
          await pause(1_500);
        } else {
          // Past the title's interference resolve (interfere.ts ends it by 2.4 s).
          await pause(2_600);
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        await pause(400);
        await page.screenshot({ path: join(SHOT_DIR, `${label}-${shot.name}.png`) as `${string}.png`, fullPage: shot.full });
        if (shot.full) continue;
        for (const track of ["a", "b", "r", "c"]) {
          const found = await page.evaluate((t: string) => {
            const section = document.querySelector<HTMLElement>(`section.hz-scene[data-track='${t}']:not([data-scene-index='0'])`);
            if (!section) return false;
            window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY - 80);
            return true;
          }, track);
          if (!found) continue;
          await pause(900);
          await page.screenshot({ path: join(SHOT_DIR, `${label}-${shot.name}-${track}.png`) as `${string}.png` });
        }
      }
      await visit(page, "hizumi/chapters/12/", "article.hz-chapter");
      await page.evaluate(() => document.querySelector("section[data-press][data-edition='aftermath']")?.scrollIntoView());
      await pause(4_000);
      await page.screenshot({ path: join(SHOT_DIR, `${label}-ch12-aftermath.png`) as `${string}.png` });
    } finally {
      await context.close();
    }
  }
  results.push({ name: "screenshots", status: "PASS", detail: SHOT_DIR });
}

/** The phase 2 views: guide with a name card, recap, lights out, and the trilogy line. */
async function takeGuideShots(browser: Browser): Promise<void> {
  for (const [viewport, label] of [[DESKTOP, "desktop"], [PHONE, "phone"]] as const) {
    const { context, page } = await openPage(browser, { viewport, played: ACTS });
    try {
      const shot = (name: string) => page.screenshot({ path: join(SHOT_DIR, `${label}-p2-${name}.png`) as `${string}.png` });
      await seed(page, {
        "hzm:reading:done": JSON.stringify(["chapter-00", "chapter-01", "chapter-02"]),
        "tsukinomi:reading:chapters:done": "18",
        "hzm:reading:entry:chapter-02": JSON.stringify({ progress: 0.4, blockIndex: 12, sceneIndex: 2, excerpt: "ข้อความทดสอบตรงที่อ่านค้างไว้", savedAt: Date.now() - 5 * 86_400_000 }),
      });
      await visit(page, "hizumi/chapters/03/", ".hz-mention[data-kind='name']");
      await page.$eval(".hz-mention[data-kind='name']", (button) => (button as HTMLElement).scrollIntoView({ block: "center" }));
      await pause(700);
      await page.click(".hz-mention[data-kind='name']");
      await pause(300);
      await shot("guide-name");
      await visit(page, "hizumi/chapters/02/", "[data-hz-recap]:not([hidden])");
      await pause(500);
      await shot("recap");
      await seed(page, { "hzm:settings:immersive": "on" });
      await visit(page, "hizumi/chapters/08/", "article.hz-chapter");
      await page.evaluate(() => {
        const scene = document.querySelectorAll<HTMLElement>("section.hz-scene")[1];
        window.scrollTo(0, scene.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2);
      });
      for (let i = 0; i < 6; i += 1) {
        await page.evaluate(() => window.scrollBy(0, 160));
        await pause(350);
      }
      await pause(500);
      await shot("lights-out");
      await seed(page, { "hzm:settings:immersive": "off" });
      await visit(page, "hizumi/", ".hz-hero");
      await pause(2_600);
      await shot("home-trilogy");
    } finally {
      await context.close();
    }
  }
}

function printTable(): void {
  const nameWidth = Math.max(5, ...results.map((result) => result.name.length));
  console.log(`\nHizumi e2e against ${BASE}\n`);
  console.log(`${"CHECK".padEnd(nameWidth)}  STATUS  DETAIL`);
  console.log(`${"-".repeat(nameWidth)}  ------  ${"-".repeat(40)}`);
  for (const result of results) {
    console.log(`${result.name.padEnd(nameWidth)}  ${result.status.padEnd(6)}  ${result.detail}`);
  }
  const failed = results.filter((result) => result.status === "FAIL").length;
  const skipped = results.filter((result) => result.status === "SKIP").length;
  console.log(`\n${results.length - failed - skipped} passed, ${failed} failed, ${skipped} skipped`);
}

// Puppeteer's pinned Chrome build may not be downloaded; fall back to the installed stable Chrome.
async function launchBrowser(): Promise<Browser> {
  try {
    return await puppeteer.launch({ headless: true });
  } catch (error) {
    if (process.env.PUPPETEER_EXECUTABLE_PATH) throw error;
    console.warn("hizumi-e2e: bundled Chrome not found, using the installed Chrome channel");
    return puppeteer.launch({ headless: true, channel: "chrome" });
  }
}

async function main(): Promise<void> {
  if (!PASSWORD) {
    console.error("hizumi-e2e: set HIZUMI_SITE_PASSWORD to the password the build was sealed with.");
    process.exitCode = 1;
    return;
  }
  try {
    const response = await fetch(url("hizumi/"));
    if (!response.ok) throw new Error(String(response.status));
  } catch {
    console.error(`hizumi-e2e: ${url("hizumi/")} is not reachable. Build with the password and serve dist first.`);
    process.exitCode = 1;
    return;
  }

  const browser = await launchBrowser();
  try {
    await checkGate(browser);
    await checkHome(browser, DESKTOP, "1440x900");
    await checkHome(browser, PHONE, "375x812");
    await checkContents(browser);
    await checkScenes(browser);
    await checkChapterParts(browser);
    await checkCutscene(browser);
    await checkReducedMotion(browser);
    await checkResume(browser);
    await checkCharacters(browser);
    await checkExtras(browser);
    await checkGuide(browser);
    await checkImmersion(browser);
    await checkCallbacks(browser);
    if (SHOTS) {
      await takeShots(browser);
      await takeGuideShots(browser);
    }
  } finally {
    await browser.close();
  }

  results.push(
    pageErrors.length
      ? { name: "no uncaught page errors", status: "FAIL", detail: pageErrors.slice(0, 5).join(" | ") }
      : { name: "no uncaught page errors", status: "PASS", detail: "" },
  );
  printTable();
  if (results.some((result) => result.status === "FAIL")) process.exitCode = 1;
}

await main();
