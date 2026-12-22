// The moon garden's own flow for hub-e2e: everything the drawn garden let a reader play with also works on the live
// walk (theme-overhaul-spec 3.4), it stands still but answers when motion is off, and gives way to v1 when it fails.

import type { Browser, Page } from "puppeteer";

import { hubUrl, openCell, parseSize, type HubTarget } from "./browser";

interface Checks {
  expect(name: string, ok: boolean, detail?: string): boolean;
}

const RECORD = `window.__garden = { stage: [], labels: [] };
document.addEventListener("hub:stage", (event) => { window.__garden.stage.push(event.detail.window + ":" + event.detail.action); });
document.addEventListener("hub:out-label", (event) => { window.__garden.labels.push(event.detail.slug); });`;
const SLUG = "lodge";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const shown = (page: Page) => page.waitForSelector("canvas[data-voyage][data-shown]", { timeout: 20_000 }).catch(() => null);
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { __garden: { stage: string[]; labels: string[] } }).__garden);
const cardState = (page: Page, slug: string) =>
  page.evaluate((name: string) => {
    const card = document.querySelector<HTMLElement>(`[data-novel-slug="${name}"]`);
    return { perches: card?.querySelectorAll(".hub-perch").length ?? 0, glow: card ? Number.parseFloat(getComputedStyle(card).getPropertyValue("--w-glow")) || 0 : 0 };
  }, slug);
const middleOf = (page: Page, selector: string) =>
  page.evaluate((query: string) => {
    const box = document.querySelector(query)?.getBoundingClientRect();
    return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2, w: box.width } : { x: 0, y: 0, w: 0 };
  }, selector);
const scrollTo = (page: Page, share: number) =>
  page.evaluate((part: number) => window.scrollTo({ top: part * (document.documentElement.scrollHeight - innerHeight), behavior: "instant" }), share);
interface Clip {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** A picture of a part of the window; a clip counts from the top of the page. */
const shoot = async (page: Page, clip: Clip) => {
  const scrolled = await page.evaluate(() => window.scrollY);
  return page.screenshot({ clip: { ...clip, y: clip.y + scrolled }, encoding: "base64", captureBeyondViewport: false });
};
/** Mean brightness of a part of the window, so that light can be told from dark. */
const lightOf = async (page: Page, clip: Clip) => {
  const shot = await shoot(page, clip);
  return page.evaluate(async (data: string) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const g = canvas.getContext("2d");
    if (!g) return -1;
    g.drawImage(image, 0, 0, 32, 32);
    const { data: pixels } = g.getImageData(0, 0, 32, 32);
    let sum = 0;
    for (let i = 0; i < pixels.length; i += 4) sum += pixels[i] + pixels[i + 1] + pixels[i + 2];
    return sum / (32 * 32 * 3);
  }, shot);
};

export async function gardenFlow(browser: Browser, target: HubTarget, rec: Checks): Promise<void> {
  const cell = await openCell(browser, parseSize("1440x900"));
  const { page } = cell;
  try {
    await page.evaluateOnNewDocument(RECORD);
    await page.goto(hubUrl(target, "mothlight"), { waitUntil: "load" });
    if (!rec.expect("the live garden appears", !!(await shown(page)))) return;

    const length = await page.evaluate(() => document.documentElement.scrollHeight);
    for (const share of [0, 0.4, 1]) {
      await scrollTo(page, share);
      await sleep(400);
      const at = await page.evaluate(() => {
        const box = document.querySelector("canvas[data-voyage]")?.getBoundingClientRect();
        return { top: box?.top ?? NaN, bottom: box ? box.bottom - innerHeight : NaN, page: document.documentElement.scrollHeight };
      });
      rec.expect(`its canvas covers the window ${share * 100}% down and leaves the page its length`, at.top <= 0 && at.bottom >= 0 && at.page === length, JSON.stringify(at));
    }

    await page.hover(`[data-novel-slug="${SLUG}"] a.novel-card`);
    await sleep(4200);
    const held = await cardState(page, SLUG);
    rec.expect("moths come to the card in view and it lights up", held.perches >= 1 && held.glow > 0.5, JSON.stringify(held));
    await page.mouse.move(4, 450);
    await sleep(2600);
    const left = await cardState(page, SLUG);
    rec.expect("they fly on when the reader looks away", left.perches === 0 && left.glow < 0.2, JSON.stringify(left));

    await scrollTo(page, 0);
    await sleep(1200);
    // The left border of the page is dark; the lantern in the reader's hand lights it.
    const corner = { x: 20, y: 640, width: 150, height: 150 };
    await page.mouse.move(700, 300);
    await sleep(900);
    const dark = await lightOf(page, corner);
    await page.mouse.move(95, 700, { steps: 6 });
    await sleep(900);
    const lit = await lightOf(page, corner);
    rec.expect("the reader's lantern lights what is near it", lit > dark * 1.25, `${dark.toFixed(1)} to ${lit.toFixed(1)}`);

    const stage = await middleOf(page, '[data-hub-hit="stage"]');
    await page.mouse.click(stage.x, stage.y);
    await page.keyboard.press("ArrowRight");
    await page.evaluate(() => document.querySelector('[data-hub-window="mid"]')?.scrollIntoView({ block: "center", behavior: "instant" }));
    await sleep(2200);
    const mid = await middleOf(page, '[data-hub-hit="mid"]');
    const under = { x: mid.x - 60, y: mid.y - 60, width: 120, height: 120 };
    await page.mouse.move(4, 450);
    await sleep(900);
    const before = await lightOf(page, under);
    await page.mouse.click(mid.x, mid.y);
    await page.mouse.move(4, 450);
    await sleep(1800);
    const hung = await lightOf(page, under);
    rec.expect("a lantern is hung on the bough", hung > before * 1.15, `${before.toFixed(1)} to ${hung.toFixed(1)}`);
    const { stage: heard } = await recorded(page);
    rec.expect("the scene windows answer", heard.join(" ") === "stage:tap stage:right mid:tap", heard.join(" "));
    rec.expect("no console errors", cell.errors.length === 0, cell.errors.slice(0, 4).join(" | "));
  } finally {
    await cell.close();
  }

  const still = await openCell(browser, parseSize("1440x900"), { reducedMotion: true });
  try {
    await still.page.goto(hubUrl(target, "mothlight"), { waitUntil: "load" });
    rec.expect("reduced motion: the same garden", !!(await shown(still.page)));
    await still.page.mouse.move(700, 300);
    await sleep(2500);
    const border = { x: 0, y: 460, width: 200, height: 400 };
    const first = await shoot(still.page, border);
    await sleep(900);
    rec.expect("reduced motion: nothing moves by itself", first === (await shoot(still.page, border)));
    const dark = await lightOf(still.page, border);
    await still.page.mouse.move(100, 660);
    await sleep(400);
    const lit = await lightOf(still.page, border);
    rec.expect("reduced motion: the lantern still follows the hand", lit > dark * 1.1, `${dark.toFixed(1)} to ${lit.toFixed(1)}`);
    await scrollTo(still.page, 1);
    await sleep(600);
    rec.expect("reduced motion: the walk still follows the page", first !== (await shoot(still.page, border)));
  } finally {
    await still.close();
  }

  // The first file is needed for any picture, the second holds the bough and the meadow and comes later.
  for (const file of ["garden.json", "garden-2.avif"]) {
    const broken = await openCell(browser, parseSize("1440x900"));
    try {
      await broken.page.setRequestInterception(true);
      broken.page.on("request", (request) => void (request.url().endsWith(`/${file}`) ? request.abort() : request.continue()));
      await broken.page.goto(hubUrl(target, "mothlight"), { waitUntil: "load" });
      await sleep(5000);
      const seen = await broken.page.evaluate(() => ({
        live: document.querySelectorAll("canvas[data-voyage]").length,
        drawn: getComputedStyle(document.querySelector('[data-hub-sky="mothlight"] canvas[data-sky-live]') as Element).display !== "none",
      }));
      rec.expect(`without ${file} the drawn garden stands in`, seen.live === 0 && seen.drawn, JSON.stringify(seen));
    } finally {
      await broken.close();
    }
  }
}
