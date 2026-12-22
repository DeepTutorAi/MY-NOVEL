// The glass city's own flow for hub-e2e (theme-overhaul-spec 3.2, M1 to M12): the lift follows the page, the
// scene answers the cards and the window buttons, a hand wipes the breath off the pane, everything stands
// still when motion is off, and the drawn scene takes over when a picture is missing.

import type { Browser, Page } from "puppeteer";

import { hubUrl, openCell, parseSize, type HubTarget } from "./browser";

interface Checks {
  expect(name: string, ok: boolean, detail?: string): boolean;
}
interface Clip {
  x: number;
  y: number;
  width: number;
  height: number;
}

const THEME = "skyglass";
const SIZE = "1536x730";
const RECORD = `window.__glass = { stage: 0 };
document.addEventListener("hub:stage", () => { window.__glass.stage += 1; });`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const shown = (page: Page) => page.waitForSelector("canvas[data-voyage][data-shown]", { timeout: 15_000 }).catch(() => null);
const asked = (page: Page) => page.evaluate(() => (window as unknown as { __glass: { stage: number } }).__glass.stage);
const glow = (page: Page, slug: string) =>
  page.evaluate((name: string) => {
    const card = document.querySelector<HTMLElement>(`[data-novel-slug="${name}"]`);
    return card ? Number.parseFloat(getComputedStyle(card).getPropertyValue("--w-glow")) || 0 : NaN;
  }, slug);
const middleOf = (page: Page, selector: string) =>
  page.evaluate((query: string) => {
    const box = document.querySelector(query)?.getBoundingClientRect();
    return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : { x: 0, y: 0 };
  }, selector);
const scrollTo = async (page: Page, share: number) => {
  await page.evaluate((s: number) => window.scrollTo({ top: s * (document.documentElement.scrollHeight - innerHeight), behavior: "instant" }), share);
  await sleep(900);
};
/** A part of the window while the page stands at its top. */
const picture = (page: Page, clip: Clip) => page.screenshot({ clip, encoding: "base64" });
/** Mean brightness of a part of the window wherever the page has scrolled to, and mean difference between neighbouring pixels: breath on the pane makes the second small. */
const look = async (page: Page, clip: Clip) => {
  const shot = await page.screenshot({ encoding: "base64" });
  return page.evaluate(async (data: string, { x, y, width, height }: Clip) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const k = image.width / innerWidth;
    const context = new OffscreenCanvas(width * k, height * k).getContext("2d") as OffscreenCanvasRenderingContext2D;
    context.drawImage(image, -x * k, -y * k);
    const { data: px } = context.getImageData(0, 0, width * k, height * k);
    let light = 0;
    let edges = 0;
    for (let i = 0; i < px.length - 8; i += 4) {
      light += px[i + 1];
      edges += Math.abs(px[i + 1] - px[i + 5]);
    }
    return { light: (light * 4) / px.length, edges: (edges * 4) / px.length };
  }, shot, clip);
};
const scenes = (page: Page) =>
  page.evaluate((key: string) => {
    const canvas = document.querySelector(`[data-hub-sky="${key}"] canvas[data-sky-live]`) as Element;
    return {
      live: document.querySelectorAll("canvas[data-voyage]").length,
      drawn: getComputedStyle(canvas).display !== "none" && Number(getComputedStyle(canvas).opacity) > 0,
    };
  }, THEME);

export async function skyglassFlow(browser: Browser, target: HubTarget, rec: Checks): Promise<void> {
  const cell = await openCell(browser, parseSize(SIZE));
  const { page } = cell;
  try {
    await page.evaluateOnNewDocument(RECORD);
    await page.goto(hubUrl(target, THEME), { waitUntil: "load" });
    if (!rec.expect("the glass city appears", !!(await shown(page)))) return;
    await sleep(1500);

    await page.hover('[data-novel-slug="lodge"] a.novel-card');
    await sleep(900);
    const lit = await glow(page, "lodge");
    await page.mouse.move(700, 4);
    await sleep(900);
    const left = await glow(page, "lodge");
    rec.expect("the card in view lights up and calms down again", lit > 0.5 && left < 0.2, `${lit} ${left}`);

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await sleep(500);
    const mobile = await middleOf(page, '[data-hub-hit="stage"]');
    await page.mouse.click(mobile.x, mobile.y);
    await page.keyboard.press("ArrowRight");
    await page.evaluate(() => document.querySelector('[data-hub-window="mid"]')?.scrollIntoView({ block: "center", behavior: "instant" }));
    await sleep(700);
    const bridge = await middleOf(page, '[data-hub-hit="mid"]');
    await page.mouse.click(bridge.x, bridge.y);
    await sleep(400);
    const answered = await asked(page);
    rec.expect("the mobile and the bridge answer", answered === 3, String(answered));

    await scrollTo(page, 1);
    const corner = { x: 110, y: 560, width: 90, height: 120 };
    const before = await look(page, corner);
    for (let i = 0; i <= 8; i += 1) await page.mouse.move(i % 2 ? 210 : 100, 555 + i * 16, { steps: 8 });
    await page.mouse.move(700, 300);
    await sleep(120);
    const after = await look(page, corner);
    rec.expect("a hand wipes the breath off the pane", after.edges > before.edges * 1.15, `${before.edges.toFixed(2)} to ${after.edges.toFixed(2)}`);
    rec.expect("no console errors", cell.errors.length === 0, cell.errors.slice(0, 4).join(" | "));
  } finally {
    await cell.close();
  }

  const still = await openCell(browser, parseSize(SIZE), { reducedMotion: true });
  try {
    await still.page.goto(hubUrl(target, THEME), { waitUntil: "load" });
    rec.expect("reduced motion: the same city", !!(await shown(still.page)));
    await sleep(2500);
    const aisle = { x: 0, y: 200, width: 220, height: 500 };
    const first = await picture(still.page, aisle);
    await sleep(900);
    rec.expect("reduced motion: nothing moves", first === (await picture(still.page, aisle)));
    const dawn = await look(still.page, aisle);
    await scrollTo(still.page, 1);
    const night = await look(still.page, aisle);
    rec.expect("reduced motion: the day still passes with the page", night.light < dawn.light * 0.9, `${dawn.light.toFixed(1)} to ${night.light.toFixed(1)}`);
  } finally {
    await still.close();
  }

  for (const missing of ["plates.json", "plain.avif"]) {
    const broken = await openCell(browser, parseSize(SIZE));
    try {
      await broken.page.setRequestInterception(true);
      broken.page.on("request", (request) => void (request.url().endsWith(`/skyglass/${missing}`) ? request.abort() : request.continue()));
      await broken.page.goto(hubUrl(target, THEME), { waitUntil: "load" });
      await sleep(4500);
      const seen = await scenes(broken.page);
      rec.expect(`without ${missing} the drawn tower stands in`, seen.live === 0 && seen.drawn, JSON.stringify(seen));
    } finally {
      await broken.close();
    }
  }
}
