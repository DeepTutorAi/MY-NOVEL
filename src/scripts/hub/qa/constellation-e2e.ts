// The silk's own flow for hub-e2e: everything the drawn scene let a reader play with also works on the live
// one (theme-overhaul-spec 3.3, M1 to M12), the reader's own constellation outlives a visit, the scene stands
// still when motion is off, and it gives way to v1 when it fails.

import type { Browser, Page } from "puppeteer";

import { nearestStar, starCatalogue, starPlace, STARS_KEY } from "../voyage/silk-stars";
import { hubUrl, openCell, parseSize, type HubTarget } from "./browser";

interface Checks {
  expect(name: string, ok: boolean, detail?: string): boolean;
}

const RECORD = `window.__silk = { stage: 0, beats: [] };
document.addEventListener("hub:stage", () => { window.__silk.stage += 1; });
new MutationObserver((list) => { for (const { target } of list) window.__silk.beats.push(target.dataset.wBeatKind); })
  .observe(document, { subtree: true, attributes: true, attributeFilter: ["data-w-beat"] });`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const shown = (page: Page) => page.waitForSelector("canvas[data-voyage][data-shown]", { timeout: 15_000 }).catch(() => null);
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { __silk: { stage: number; beats: string[] } }).__silk);
const glowOf = (page: Page, slug: string) =>
  page.evaluate((name: string) => {
    const card = document.querySelector<HTMLElement>(`[data-novel-slug="${name}"], [data-upcoming-slug="${name}"]`);
    return card ? Number.parseFloat(getComputedStyle(card).getPropertyValue("--w-glow")) || 0 : -1;
  }, slug);
const scrollTo = (page: Page, y: number) => page.evaluate((top: number) => window.scrollTo({ top, behavior: "instant" }), y);
const storedThreads = (page: Page) => page.evaluate((key: string) => JSON.parse(localStorage.getItem(key) ?? "[]") as number[][], STARS_KEY);

/** Stars of the catalogue in open sky at this scroll position, with their places in the window. */
async function freeStars(page: Page): Promise<{ star: number; x: number; y: number }[]> {
  const view = await page.evaluate(() => ({ w: innerWidth, h: innerHeight, down: scrollY / (document.documentElement.scrollHeight - innerHeight) }));
  const stars = starCatalogue();
  const inSight: { star: number; x: number; y: number }[] = [];
  for (let x = 24; x < view.w - 24; x += 20) {
    for (let y = 24; y < view.h - 24; y += 20) {
      const star = nearestStar(stars, view, x, y, 15);
      if (star >= 0 && !inSight.some((entry) => entry.star === star)) inSight.push({ star, ...starPlace(stars, star, view) });
    }
  }
  const open = await page.evaluate(
    (places: { x: number; y: number }[]) =>
      places.map(({ x, y }) => {
        const boxes = [...document.querySelectorAll(".novel-card, .hub-start, .resume-card, .hub-topbar, .hub-title-group, .hub-side-note")].map((el) => el.getBoundingClientRect());
        return !boxes.some((box) => x > box.x - 12 && x < box.right + 12 && y > box.y - 12 && y < box.bottom + 12);
      }),
    inSight,
  );
  return inSight.filter((_, i) => open[i]);
}

/** How many live scenes the page holds, and whether the drawn one shows. */
const standIn = (page: Page) =>
  page.evaluate(() => {
    const drawn = document.querySelector('[data-hub-sky="constellation"] canvas[data-sky-live]');
    return { live: document.querySelectorAll("canvas[data-voyage]").length, drawn: drawn !== null && getComputedStyle(drawn).display !== "none" };
  });

/** The water under the start panel with the silk on both sides of it, at the top of the page. */
const waterStrip = (page: Page) =>
  page.screenshot({ clip: { x: 0, y: 395, width: 1440, height: 170 }, encoding: "base64", captureBeyondViewport: false });

/** How many pixels of two such pictures differ clearly; breath and dust alone change only little. */
const clearlyChanged = (page: Page, before: string, after: string) =>
  page.evaluate(
    async (sources: string[]) => {
      const [a, b] = await Promise.all(
        sources.map(async (source) => {
          const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${source}`)).blob());
          const context = new OffscreenCanvas(image.width, image.height).getContext("2d") as OffscreenCanvasRenderingContext2D;
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      let count = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 40) count += 1;
      return count;
    },
    [before, after],
  );

/** Everything a hand or a card can start that needs time to end: strings, rings, the whale, twist, shuttle, press, pick. */
async function touchEverything(page: Page): Promise<void> {
  await page.mouse.click(90, 480);
  await page.mouse.move(150, 470, { steps: 6 });
  await page.mouse.click(520, 520);
  await page.evaluate(() => {
    const send = (name: string, detail: object) => document.dispatchEvent(new CustomEvent(name, { detail }));
    send("hub:stage", { window: "stage", action: "left" });
    send("hub:stage", { window: "mid", action: "tap" });
    send("hub:press", { slug: "lodge", kind: "open" });
    send("hub:pick", { slug: "tsukinomi", reason: "new", origin: "head" });
  });
  await page.mouse.move(4, 4);
}

export async function silkFlow(browser: Browser, target: HubTarget, rec: Checks): Promise<void> {
  const cell = await openCell(browser, parseSize("1440x900"));
  const { page } = cell;
  try {
    await page.evaluateOnNewDocument(RECORD);
    await page.goto(hubUrl(target, "constellation"), { waitUntil: "load" });
    if (!rec.expect("the live silk appears", !!(await shown(page)))) return;
    await sleep(2500);
    const early = await waterStrip(page);
    await sleep(2500);
    const late = await waterStrip(page);
    const swum = await clearlyChanged(page, early, late);
    rec.expect("the whale swims by itself", swum > 2500, `${swum} px`);
    await page.mouse.click(90, 480);
    await sleep(120);
    const swung = await clearlyChanged(page, late, await waterStrip(page));
    rec.expect("a click on the silk makes it swing", swung > 2500, `${swung} px`);

    // The whale answers a click on free water: the pool reports it, and the page does not move or complain.
    const water = await page.evaluate(() => {
      const box = document.querySelector('[data-hub-hit="stage"]')?.getBoundingClientRect();
      return { x: innerWidth * 0.36, y: box ? box.y + box.height * 0.8 : 520 };
    });
    await page.mouse.click(water.x, water.y);
    await sleep(3200);
    rec.expect("a click on the water reaches the pool", (await recorded(page)).stage === 1, String((await recorded(page)).stage));

    await scrollTo(page, 420);
    await sleep(300);
    await page.hover('[data-novel-slug="lodge"] a.novel-card');
    await sleep(900);
    const lit = await glowOf(page, "lodge");
    await page.mouse.move(4, 450);
    await sleep(900);
    const left = await glowOf(page, "lodge");
    rec.expect("the card in view lights up and calms down again", lit > 0.5 && left < 0.2, JSON.stringify({ lit, left }));
    rec.expect("its thread is tugged", (await recorded(page)).beats.includes("tug"), (await recorded(page)).beats.join(","));

    await scrollTo(page, 0);
    await sleep(500);
    for (const [name, keys] of [["stage", ["Enter", "ArrowLeft", "ArrowRight"]], ["mid", ["Enter", "ArrowRight"]]] as const) {
      await page.evaluate((key: string) => document.querySelector(`[data-hub-window="${key}"]`)?.scrollIntoView({ block: "center", behavior: "instant" }), name);
      await sleep(500);
      await page.focus(`[data-hub-hit="${name}"]`);
      for (const key of keys) await page.keyboard.press(key);
      await sleep(700);
    }
    const { stage, beats } = await recorded(page);
    rec.expect("pool and loom answer taps and arrows", stage === 6, String(stage));
    rec.expect("the wave from the pool runs behind the cards", beats.includes("resonance"), beats.join(","));

    await scrollTo(page, 1300);
    await sleep(900);
    const [first, second, third] = await freeStars(page);
    if (rec.expect("there are free stars beside the cards", third !== undefined)) {
      for (const { x, y } of [first, second, third]) {
        await page.mouse.click(x, y);
        await sleep(120);
      }
      const tied = await storedThreads(page);
      rec.expect("clicking star after star ties them", tied.length === 2 && tied[1].includes(third.star), JSON.stringify(tied));
      await page.reload({ waitUntil: "load" });
      await shown(page);
      await sleep(600);
      rec.expect("the reader's figure is still there after a reload", JSON.stringify(await storedThreads(page)) === JSON.stringify(tied));
      await scrollTo(page, 1300);
      await sleep(900);
      await page.mouse.click(second.x, second.y);
      await sleep(200);
      rec.expect("clicking a tied star undoes its threads", (await storedThreads(page)).length === 0, JSON.stringify(await storedThreads(page)));
    }
    rec.expect("no console errors", cell.errors.length === 0, cell.errors.slice(0, 4).join(" | "));
  } finally {
    await cell.close();
  }

  const still = await openCell(browser, parseSize("1440x900"), { reducedMotion: true });
  try {
    await still.page.goto(hubUrl(target, "constellation"), { waitUntil: "load" });
    rec.expect("reduced motion: the same silk", !!(await shown(still.page)));
    await sleep(5000);
    // The strip beside the cards, in page px, below the glow of the page's title, which Chrome may paint anew.
    // Capturing beyond the viewport would resize the window and the scene.
    const shot = async () => {
      const top = await still.page.evaluate(() => scrollY);
      return still.page.screenshot({ clip: { x: 0, y: top + 260, width: 170, height: 500 }, encoding: "base64", captureBeyondViewport: false });
    };
    const before = await shot();
    await sleep(900);
    rec.expect("reduced motion: nothing moves", before === (await shot()));
    await scrollTo(still.page, 1100);
    await sleep(700);
    const after = await shot();
    rec.expect("reduced motion: another place shows another form", after !== before);

    await scrollTo(still.page, 0);
    await still.page.mouse.move(4, 4);
    await sleep(700);
    const calm = await waterStrip(still.page);
    await touchEverything(still.page);
    await sleep(700);
    rec.expect("reduced motion: touching silk and water leaves no mark", calm === (await waterStrip(still.page)));
  } finally {
    await still.close();
  }

  const paused = await openCell(browser, parseSize("1440x900"));
  try {
    const { page } = paused;
    const pause = async () => {
      await page.click(".hub-topbar [data-hub-picker-open]");
      await page.waitForSelector("#hub-theme-picker[data-open]", { timeout: 4000 });
      await page.click("[data-hub-motion-switch]");
      await page.click("[data-hub-picker-close]");
      await page.mouse.move(4, 4);
      await sleep(1000);
    };
    await page.goto(hubUrl(target, "constellation"), { waitUntil: "load" });
    await shown(page);
    await sleep(5000);
    await touchEverything(page);
    await pause();
    const calm = await waterStrip(page);
    await sleep(900);
    rec.expect("pause in the middle of a swing: nothing moves", calm === (await waterStrip(page)));
    await touchEverything(page);
    await sleep(700);
    rec.expect("pause: touching silk and water leaves no mark", calm === (await waterStrip(page)));
    await pause();
    await sleep(2500);
    const again = await clearlyChanged(page, calm, await waterStrip(page));
    rec.expect("after the pause the whale swims on", again > 2500, `${again} px`);
    rec.expect("pause: no console errors", paused.errors.length === 0, paused.errors.slice(0, 4).join(" | "));
  } finally {
    await paused.close();
  }

  const broken = await openCell(browser, parseSize("1440x900"));
  try {
    await broken.page.setRequestInterception(true);
    broken.page.on("request", (request) => void (request.url().endsWith("/sky.avif") ? request.abort() : request.continue()));
    await broken.page.goto(hubUrl(target, "constellation"), { waitUntil: "load" });
    await sleep(3000);
    const seen = await standIn(broken.page);
    rec.expect("without its night the drawn scene stands in", seen.live === 0 && seen.drawn, JSON.stringify(seen));
  } finally {
    await broken.close();
  }

  // The connection may be lost after the scene has loaded and before the builder of its forms has.
  const cutOff = await openCell(browser, parseSize("1440x900"));
  try {
    await cutOff.page.setRequestInterception(true);
    cutOff.page.on("request", (request) => void (/silk-(worker|forms)/.test(request.url()) ? request.abort() : request.continue()));
    await cutOff.page.goto(hubUrl(target, "constellation"), { waitUntil: "load" });
    await sleep(5000);
    const seen = await standIn(cutOff.page);
    rec.expect("without anything to build its forms the drawn scene stands in", seen.live === 0 && seen.drawn, JSON.stringify(seen));
  } finally {
    await cutOff.close();
  }

  // A page policy or an old browser may refuse the worker: the forms are then built on the page itself.
  const alone = await openCell(browser, parseSize("1440x900"));
  try {
    await alone.page.evaluateOnNewDocument("delete globalThis.Worker;");
    await alone.page.goto(hubUrl(target, "constellation"), { waitUntil: "load" });
    rec.expect("without a worker the silk still appears", !!(await shown(alone.page)));
    rec.expect("without a worker: no console errors", alone.errors.length === 0, alone.errors.slice(0, 4).join(" | "));
  } finally {
    await alone.close();
  }
}
