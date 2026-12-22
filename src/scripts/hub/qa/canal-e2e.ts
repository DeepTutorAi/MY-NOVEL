// The GPU scenes' own flows for hub-e2e: everything a drawn scene let a reader play with also works on
// the canal and in the live library (theme-overhaul-spec 3.5 and 3.1, M1 to M9), each stands still when
// motion is off, and the reader's choice between the drawn scene (v1) and the live one (v2) holds.

import type { Browser, Page } from "puppeteer";

import { hubUrl, openCell, parseSize, settle, type HubTarget } from "./browser";
import type { HubThemeKey } from "../world/types";

interface Checks {
  expect(name: string, ok: boolean, detail?: string): boolean;
}

const RECORD = `window.__canal = { stage: 0, said: [] };
document.addEventListener("hub:stage", () => { window.__canal.stage += 1; });
document.addEventListener("hub:out-announce", (event) => { window.__canal.said.push(event.detail.text); });`;
/** A steady beat inside the 0.8 to 1.6 s the fireflies can follow, and enough of it for the whole bank. */
const BEAT_MS = 1000;
const BEATS = 9;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { __canal: { stage: number; said: string[] } }).__canal);
const cardState = (page: Page, slug: string) =>
  page.evaluate((name: string) => {
    const card = document.querySelector<HTMLElement>(`[data-novel-slug="${name}"]`);
    return { perches: card?.querySelectorAll(".hub-perch").length ?? 0, glow: card ? Number.parseFloat(getComputedStyle(card).getPropertyValue("--w-glow")) || 0 : 0 };
  }, slug);
const middleOf = (page: Page, selector: string) =>
  page.evaluate((query: string) => {
    const box = document.querySelector(query)?.getBoundingClientRect();
    return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : { x: 0, y: 0 };
  }, selector);

export async function canalFlow(browser: Browser, target: HubTarget, rec: Checks): Promise<void> {
  const cell = await openCell(browser, parseSize("1440x900"));
  const { page } = cell;
  try {
    await page.evaluateOnNewDocument(RECORD);
    await page.goto(hubUrl(target, "firefly"), { waitUntil: "load" });
    const shown = await page.waitForSelector("canvas[data-voyage][data-shown]", { timeout: 15_000 }).catch(() => null);
    if (!rec.expect("the canal replaces its still picture", !!shown)) return;

    await page.hover('[data-novel-slug="lodge"] a.novel-card');
    await sleep(2400);
    const held = await cardState(page, "lodge");
    rec.expect("fireflies settle on the card in view and its lamp brightens", held.perches === 1 && held.glow > 0.5, JSON.stringify(held));
    await page.mouse.move(4, 450);
    await sleep(2800);
    const left = await cardState(page, "lodge");
    rec.expect("they leave when the reader looks away", left.perches === 0 && left.glow < 0.2, JSON.stringify(left));

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await sleep(400);
    const branch = await middleOf(page, '[data-hub-hit="stage"]');
    await page.mouse.click(branch.x, branch.y);
    await page.keyboard.press("ArrowLeft");
    rec.expect("the branch and the paddle reach the scene", (await recorded(page)).stage === 2, String((await recorded(page)).stage));

    await page.evaluate(() => document.querySelector('[data-hub-window="mid"]')?.scrollIntoView({ block: "center", behavior: "instant" }));
    await sleep(900);
    const river = await middleOf(page, '[data-hub-hit="mid"]');
    let due = Date.now();
    for (let i = 0; i < BEATS; i += 1) {
      await page.mouse.click(river.x, river.y);
      due += BEAT_MS;
      await sleep(Math.max(0, due - Date.now()));
    }
    const { said } = await recorded(page);
    rec.expect("a steady rhythm on the river is taken up and said once", said.length === 1, JSON.stringify(said));
    rec.expect("no console errors", cell.errors.length === 0, cell.errors.slice(0, 4).join(" | "));
  } finally {
    await cell.close();
  }

  const still = await openCell(browser, parseSize("1440x900"), { reducedMotion: true });
  try {
    await still.page.goto(hubUrl(target, "firefly"), { waitUntil: "load" });
    await settle(still.page, 900);
    const seen = await still.page.evaluate(() => ({
      canvases: document.querySelectorAll("canvas[data-voyage]").length,
      picture: getComputedStyle(document.querySelector('[data-hub-sky="firefly"]') as Element).backgroundImage.includes("firefly-poster"),
    }));
    rec.expect("reduced motion: the still picture, and no scene", seen.canvases === 0 && seen.picture, JSON.stringify(seen));
  } finally {
    await still.close();
  }
}

/** The live library: it lies on the page, answers the reader, stands still on request and gives way to v1 when it fails. */
export async function hallFlow(browser: Browser, target: HubTarget, rec: Checks): Promise<void> {
  const shown = (page: Page) => page.waitForSelector("canvas[data-voyage][data-shown]", { timeout: 15_000 }).catch(() => null);
  const canvasAt = (page: Page) =>
    page.evaluate(() => {
      const box = document.querySelector("canvas[data-voyage]")?.getBoundingClientRect();
      return { top: box?.top ?? NaN, bottom: box ? box.bottom - innerHeight : NaN, page: document.documentElement.scrollHeight };
    });
  const cell = await openCell(browser, parseSize("1440x900"));
  const { page } = cell;
  try {
    await page.evaluateOnNewDocument(RECORD);
    await page.goto(hubUrl(target, "pages-stars"), { waitUntil: "load" });
    if (!rec.expect("the live library appears", !!(await shown(page)))) return;

    const { page: length } = await canvasAt(page);
    for (const share of [0, 0.4, 1]) {
      await page.evaluate((y: number) => window.scrollTo({ top: y * (document.documentElement.scrollHeight - innerHeight), behavior: "instant" }), share);
      await sleep(350);
      const at = await canvasAt(page);
      rec.expect(`its canvas covers the window ${share * 100}% down and leaves the page its length`, at.top <= 0 && at.bottom >= 0 && at.page === length, JSON.stringify(at));
    }

    await page.hover('[data-novel-slug="lodge"] a.novel-card');
    await sleep(900);
    const lit = await cardState(page, "lodge");
    await page.mouse.move(4, 450);
    await sleep(900);
    const left = await cardState(page, "lodge");
    rec.expect("the card in view lights up and calms down again", lit.glow > 0.5 && left.glow < 0.2, JSON.stringify({ lit, left }));

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await sleep(400);
    const ledge = await middleOf(page, '[data-hub-hit="stage"]');
    await page.mouse.click(ledge.x, ledge.y);
    await page.keyboard.press("ArrowRight");
    await page.evaluate(() => document.querySelector('[data-hub-window="mid"]')?.scrollIntoView({ block: "center", behavior: "instant" }));
    await sleep(700);
    const book = await middleOf(page, '[data-hub-hit="mid"]');
    await page.mouse.click(book.x, book.y);
    await sleep(1200);
    rec.expect("the ledge and the great book answer", (await recorded(page)).stage === 3, String((await recorded(page)).stage));
    rec.expect("no console errors", cell.errors.length === 0, cell.errors.slice(0, 4).join(" | "));
  } finally {
    await cell.close();
  }

  const still = await openCell(browser, parseSize("1440x900"), { reducedMotion: true });
  try {
    await still.page.goto(hubUrl(target, "pages-stars"), { waitUntil: "load" });
    rec.expect("reduced motion: the same library", !!(await shown(still.page)));
    await sleep(600);
    const aisle = { x: 0, y: 460, width: 170, height: 400 };
    const first = await still.page.screenshot({ clip: aisle, encoding: "base64", captureBeyondViewport: false });
    await sleep(900);
    rec.expect("reduced motion: nothing moves", first === (await still.page.screenshot({ clip: aisle, encoding: "base64", captureBeyondViewport: false })));
    await still.page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
    await sleep(500);
    const at = await canvasAt(still.page);
    rec.expect("reduced motion: it still scrolls with the page", at.top <= 0 && at.bottom >= 0, JSON.stringify(at));
  } finally {
    await still.close();
  }

  const broken = await openCell(browser, parseSize("1440x900"));
  try {
    await broken.page.setRequestInterception(true);
    broken.page.on("request", (request) => void (request.url().endsWith("/hall.json") ? request.abort() : request.continue()));
    await broken.page.goto(hubUrl(target, "pages-stars"), { waitUntil: "load" });
    await sleep(3000);
    const seen = await scenes(broken.page, "pages-stars");
    rec.expect("without its pictures the drawn library stands in", seen.live === 0 && seen.drawn, JSON.stringify(seen));
  } finally {
    await broken.close();
  }
}

/** What the page shows of a theme's two scenes, and what it remembers. */
const scenes = (page: Page, theme: string) =>
  page.evaluate((key: string) => {
    const canvas = document.querySelector(`[data-hub-sky="${key}"] canvas[data-sky-live]`) as Element;
    return {
      live: document.querySelectorAll("canvas[data-voyage]").length,
      drawn: getComputedStyle(canvas).display !== "none" && Number(getComputedStyle(canvas).opacity) > 0,
      kept: localStorage.getItem("piichan-novels:hub-v1"),
    };
  }, theme);

export async function versionFlow(browser: Browser, target: HubTarget, rec: Checks, theme: HubThemeKey): Promise<void> {
  const cell = await openCell(browser, parseSize("1440x900"));
  const { page } = cell;
  const choose = async (version: "v1" | "v2") => {
    await page.click(".hub-topbar [data-hub-picker-open]");
    await page.waitForSelector("#hub-theme-picker[data-open]", { timeout: 4000 });
    await page.evaluate(
      (key: string, value: string) => {
        document.querySelector<HTMLInputElement>(`input[data-hub-version="${key}"][value="${value}"]`)?.click();
      },
      theme,
      version,
    );
    await sleep(2600);
    await page.click("[data-hub-picker-close]");
    return scenes(page, theme);
  };
  try {
    await page.goto(hubUrl(target, theme), { waitUntil: "load" });
    await page.waitForSelector("canvas[data-voyage]", { timeout: 15_000 }).catch(() => null);
    const v1 = await choose("v1");
    rec.expect("v1 brings back the drawn scene and is remembered", v1.live === 0 && v1.drawn && v1.kept === theme, JSON.stringify(v1));

    const hit = await middleOf(page, '[data-hub-hit="stage"]');
    await page.mouse.move(hit.x, hit.y);
    await sleep(300);
    const label = await page.evaluate(() => Math.max(...[...document.querySelectorAll(".hub-hit-label")].map((e) => e.getBoundingClientRect().width)));
    rec.expect("no text explains the scene button on hover", label <= 1, `${label} px`);

    await page.reload({ waitUntil: "load" });
    await sleep(1500);
    const again = await scenes(page, theme);
    rec.expect("v1 is still there after a reload", again.live === 0 && again.drawn, JSON.stringify(again));

    const v2 = await choose("v2");
    rec.expect("v2 brings the live scene back", v2.live === 1 && !v2.drawn && v2.kept === null, JSON.stringify(v2));

    await page.goto(hubUrl(target, "skyglass"), { waitUntil: "load" });
    await sleep(1200);
    await choose("v2");
    const chosen = await page.evaluate(() => document.documentElement.dataset.hubTheme);
    rec.expect("a version chooses its theme, even one that is marked already", chosen === theme, chosen);
    rec.expect("no console errors", cell.errors.length === 0, cell.errors.slice(0, 4).join(" | "));
  } finally {
    await cell.close();
  }

  const plain = await openCell(browser, parseSize("1440x900"));
  try {
    await plain.page.evaluateOnNewDocument(() => {
      const get = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, options?: unknown) => RenderingContext | null;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, options?: unknown) {
        return kind === "webgl2" ? null : get.call(this, kind, options);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    await plain.page.goto(hubUrl(target, theme), { waitUntil: "load" });
    await sleep(3500);
    const seen = await scenes(plain.page, theme);
    const button = await plain.page.evaluate(() => document.querySelector<HTMLButtonElement>('[data-hub-hit="stage"]')?.disabled);
    rec.expect("without WebGL2 the drawn scene stands in, and is not taken for the reader's choice", seen.live === 0 && seen.drawn && seen.kept === null && button === false, JSON.stringify({ ...seen, button }));
  } finally {
    await plain.close();
  }
}
