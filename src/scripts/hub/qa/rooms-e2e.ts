// The painted rooms' own flow for hub-e2e: the way through the rooms follows the page, the walls answer the reader's
// light and touch, and where the live scene does not run (phones, still readers, failures) pictures of the same rooms
// take its place.

import type { Browser, Page } from "puppeteer";

import { hubUrl, openCell, parseSize, type HubTarget } from "./browser";

interface Checks {
  expect(name: string, ok: boolean, detail?: string): boolean;
}

const RECORD = `window.__rooms = [];
document.addEventListener("hub:stage", (event) => { window.__rooms.push(event.detail.window + ":" + event.detail.action); });`;
const SKY = '[data-hub-sky="fusuma"]';
const SLUG = "lodge";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const shown = (page: Page) => page.waitForSelector(`${SKY} canvas[data-shown]`, { timeout: 20_000 }).catch(() => null);
/** Where the reader is: 0 to 3 for the rooms, 4 before the open country; and which still picture stands there, if any. */
const place = (page: Page) =>
  page.evaluate((selector: string) => {
    const sky = document.querySelector<HTMLElement>(selector);
    const picture = sky?.querySelector<HTMLImageElement>("img[data-shown]");
    return { room: sky?.dataset.room ?? "", live: sky?.querySelectorAll("canvas[data-voyage]").length ?? 0, picture: picture?.naturalWidth ? (picture.src.split("/").pop() ?? "") : "" };
  }, SKY);
const scrollTo = (page: Page, share: number) =>
  page.evaluate((part: number) => window.scrollTo({ top: part * (document.documentElement.scrollHeight - innerHeight), behavior: "instant" }), share);
const middleOf = (page: Page, selector: string) =>
  page.evaluate((query: string) => {
    const box = document.querySelector(query)?.getBoundingClientRect();
    return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : { x: 0, y: 0 };
  }, selector);

interface Clip {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** Mean colour of a part of the window. */
const colourOf = async (page: Page, clip: Clip) => {
  const scrolled = await page.evaluate(() => window.scrollY);
  const shot = await page.screenshot({ clip: { ...clip, y: clip.y + scrolled }, encoding: "base64", captureBeyondViewport: false });
  return page.evaluate(async (data: string) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 24;
    canvas.height = 24;
    const g = canvas.getContext("2d");
    if (!g) return { r: 0, g: 0, b: 0 };
    g.drawImage(image, 0, 0, 24, 24);
    const { data: pixels } = g.getImageData(0, 0, 24, 24);
    const sum = [0, 0, 0];
    for (let i = 0; i < pixels.length; i += 4) for (let k = 0; k < 3; k += 1) sum[k] += pixels[i + k];
    return { r: sum[0] / 576, g: sum[1] / 576, b: sum[2] / 576 };
  }, shot);
};
type Colour = Awaited<ReturnType<typeof colourOf>>;
const say = ({ r, g, b }: Colour) => `${r.toFixed(0)} ${g.toFixed(0)} ${b.toFixed(0)}`;
const light = ({ r, g, b }: Colour) => r + g + b;

/** The left border of the page, which no card covers. */
const BORDER: Clip = { x: 4, y: 330, width: 150, height: 260 };

export async function roomsFlow(browser: Browser, target: HubTarget, rec: Checks): Promise<void> {
  const cell = await openCell(browser, parseSize("1440x900"));
  const { page } = cell;
  try {
    await page.evaluateOnNewDocument(RECORD);
    await page.goto(hubUrl(target, "fusuma"), { waitUntil: "load" });
    if (!rec.expect("the live rooms appear", !!(await shown(page)))) return;
    await sleep(2500);

    const seen: { room: string; colour: Colour }[] = [];
    for (const share of [0, 0.3, 0.55, 0.88, 1]) {
      await scrollTo(page, share);
      await sleep(1500);
      seen.push({ room: (await place(page)).room, colour: await colourOf(page, BORDER) });
    }
    rec.expect("scrolling leads through the four rooms to the open doors", seen.map(({ room }) => room).join() === "0,1,2,3,4", seen.map(({ room }) => room).join());
    const gold = seen.slice(0, 3).every(({ colour }) => colour.r > colour.b * 1.35);
    rec.expect("three rooms are gold, the fourth is silver and blue", gold && seen[3].colour.b > seen[3].colour.r, seen.map(({ colour }) => say(colour)).join(" | "));
    const view = await middleOf(page, ".hub-footer-next");
    const sky = await colourOf(page, { x: 640, y: view.y - 160, width: 160, height: 90 });
    rec.expect("the last doors open on the sky before sunrise", sky.b > 110 && light(sky) > 380, say(sky));

    await scrollTo(page, 0);
    await sleep(1500);
    // Light falls where the pointer is.
    const right: Clip = { x: 1230, y: 560, width: 190, height: 170 };
    await page.mouse.move(120, 300);
    await sleep(1300);
    const dim = await colourOf(page, right);
    await page.mouse.move(1325, 645, { steps: 6 });
    await sleep(1300);
    const lit = await colourOf(page, right);
    rec.expect("the candle in the reader's hand lights the leaf near it", light(lit) > light(dim) * 1.08, `${say(dim)} to ${say(lit)}`);

    const stage = await middleOf(page, '[data-hub-hit="stage"]');
    const around: Clip = { x: stage.x - 90, y: stage.y - 60, width: 180, height: 120 };
    await page.mouse.move(120, 300);
    await sleep(1300);
    const calm = await colourOf(page, around);
    await page.mouse.click(stage.x, stage.y);
    await sleep(140);
    const rung = await colourOf(page, around);
    rec.expect("a touched door answers with light", light(rung) > light(calm) * 1.05, `${say(calm)} to ${say(rung)}`);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowRight");
    await page.evaluate(() => document.querySelector('[data-hub-window="mid"]')?.scrollIntoView({ block: "center", behavior: "instant" }));
    await sleep(900);
    const mid = await middleOf(page, '[data-hub-hit="mid"]');
    await page.mouse.click(mid.x, mid.y);
    const heard = await page.evaluate(() => (window as unknown as { __rooms: string[] }).__rooms.join(" "));
    rec.expect("the scene windows answer the pointer and the keys", heard === "stage:tap stage:left stage:right mid:tap", heard);

    await page.hover(`[data-novel-slug="${SLUG}"] a.novel-card`);
    await sleep(900);
    const glow = await page.evaluate((slug: string) => Number.parseFloat(getComputedStyle(document.querySelector(`[data-novel-slug="${slug}"]`) as Element).getPropertyValue("--w-glow")) || 0, SLUG);
    rec.expect("the scroll the reader looks at takes the light of the lamps", glow > 0.5, String(glow));

    // The pause of the page: pictures take the place of the scene, at the same place on the way.
    await scrollTo(page, 0.55);
    await sleep(900);
    await page.evaluate(() => (window as unknown as { __hubTheme: { setMotion(still: boolean): void } }).__hubTheme.setMotion(true));
    await page.evaluate(() => document.dispatchEvent(new CustomEvent("hub:motion", { detail: { still: true } })));
    await sleep(1800);
    const paused = await place(page);
    rec.expect("paused, a still picture of the same room stands there", paused.live === 0 && paused.picture === "still-wide-2.avif", JSON.stringify(paused));
    await page.evaluate(() => (window as unknown as { __hubTheme: { setMotion(still: boolean): void } }).__hubTheme.setMotion(false));
    await page.evaluate(() => document.dispatchEvent(new CustomEvent("hub:motion", { detail: { still: false } })));
    rec.expect("and the live rooms come back", !!(await shown(page)));
    rec.expect("no console errors", cell.errors.length === 0, cell.errors.slice(0, 4).join(" | "));
  } finally {
    await cell.close();
  }

  for (const [size, kind] of [["390x844", "tall"], ["844x390", "wide"]] as const) {
    const phone = await openCell(browser, parseSize(size));
    try {
      await phone.page.goto(hubUrl(target, "fusuma"), { waitUntil: "load" });
      await sleep(900);
      const pictures: string[] = [];
      for (const share of [0, 0.25, 0.5, 0.86, 1]) {
        await scrollTo(phone.page, share);
        await sleep(1700);
        const { live, room, picture } = await place(phone.page);
        pictures.push(live > 0 ? "live" : room === "0" && picture === "" ? "sheet" : picture);
      }
      const wanted = ["sheet", ...[1, 2, 3, 4].map((i) => `still-${kind}-${i}.avif`)];
      rec.expect(`${size}: pictures of the rooms change with the page`, pictures.join() === wanted.join(), pictures.join(" "));
      rec.expect(`${size}: no console errors`, phone.errors.length === 0, phone.errors.slice(0, 4).join(" | "));
    } finally {
      await phone.close();
    }
  }

  const still = await openCell(browser, parseSize("1440x900"), { reducedMotion: true });
  try {
    await still.page.goto(hubUrl(target, "fusuma"), { waitUntil: "load" });
    await sleep(1500);
    await scrollTo(still.page, 0.88);
    await sleep(1200);
    const quiet = await place(still.page);
    rec.expect("reduced motion: pictures only", quiet.live === 0 && quiet.picture === "still-wide-3.avif", JSON.stringify(quiet));
  } finally {
    await still.close();
  }

  // Without the first room there is no scene; without a later one its walls stay plain gold and the walk goes on.
  for (const [file, live] of [["spring-end.avif", 0], ["autumn-end.avif", 1]] as const) {
    const broken = await openCell(browser, parseSize("1440x900"));
    try {
      await broken.page.setRequestInterception(true);
      broken.page.on("request", (request) => void (request.url().endsWith(`/${file}`) ? request.abort() : request.continue()));
      await broken.page.goto(hubUrl(target, "fusuma"), { waitUntil: "load" });
      await sleep(5000);
      await scrollTo(broken.page, 0.55);
      await sleep(1800);
      const state = await place(broken.page);
      rec.expect(`without ${file} ${live ? "the live rooms go on" : "still pictures stand in"}`, state.live === live && state.room === "2" && (live === 1 || state.picture === "still-wide-2.avif"), JSON.stringify(state));
    } finally {
      await broken.close();
    }
  }
}
