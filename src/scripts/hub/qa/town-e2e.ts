// The seasonal theme in a real browser: it opens and closes with the Thai calendar, and its town runs on Thai time.
// Serves a build in this process and gives each reader a clock of their own, set before the page loads.
//
// Usage: tsx src/scripts/hub/qa/town-e2e.ts [distDir=dist] [--only gate|town]

import { mkdirSync } from "node:fs";
import type { HTTPRequest } from "puppeteer";

import { MELT_S } from "../voyage/town/tour";
import { momentAt, slotAt, STAY_S, tourAt } from "../voyage/town/town-core";
import { launch, openCell, parseSize, type Size } from "./browser";
import { serveDist } from "./serve-dist";

const OVERRIDE = "piichan-novels:theme-override";
const SEASON = "piichan-novels:season-theme";
const MOTION = "piichan-novels:hub-motion";
const DESK: Size = { ...parseSize("1536x730"), dpr: 1.25 };
const SHOTS = ".qa/town-e2e";

const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : "";
const dist = args.find((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--only") ?? "dist";

const results: boolean[] = [];
const check = (name: string, ok: boolean, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` | ${detail}` : ""}`);
};
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
async function until(test: () => Promise<boolean>, ms = 4000): Promise<boolean> {
  const end = Date.now() + ms;
  for (;;) {
    if (await test()) return true;
    if (Date.now() > end) return false;
    await sleep(80);
  }
}

mkdirSync(SHOTS, { recursive: true });
const server = await serveDist(dist);
const browser = await launch();

interface ReaderOptions {
  zone?: string;
  size?: Size;
  storage?: Record<string, string>;
  reducedMotion?: boolean;
  before?: () => void;
}

/** A fresh reader whose clock starts at a Thai time and runs on by itself. */
async function reader(thai: string, { zone = "Asia/Bangkok", size = DESK, storage = {}, reducedMotion = false, before }: ReaderOptions = {}) {
  const cell = await openCell(browser, size, { storage, reducedMotion });
  const { page } = cell;
  await page.emulateTimezone(zone);
  if (before) await page.evaluateOnNewDocument(before);
  let offset = 0;
  let script: string | null = null;
  /** Every page from now on starts with this clock. */
  const wind = async (ms: number) => {
    offset = ms;
    if (script) await page.removeScriptToEvaluateOnNewDocument(script);
    ({ identifier: script } = await page.evaluateOnNewDocument((ms: number) => {
      const own = window as unknown as { __offset?: number };
      if (own.__offset !== undefined) return;
      own.__offset = ms;
      const Real = Date;
      const now = () => Real.now() + (own.__offset ?? 0);
      window.Date = class extends Real {
        constructor(...parts: unknown[]) {
          super(...((parts.length > 0 ? parts : [now()]) as [number]));
        }
        static now() {
          return now();
        }
      } as DateConstructor;
    }, offset));
  };
  const setClock = (next: string) => wind(Date.parse(`${next}+07:00`) - Date.now());
  await setClock(thai);
  return {
    ...cell,
    setClock,
    /** The reader's own time now, in ms. */
    now: () => Date.now() + offset,
    /** Moves the clock of the open page and of those after it. */
    skip: async (seconds: number) => {
      await wind(offset + seconds * 1000);
      await page.evaluate((ms: number) => {
        (window as unknown as { __offset: number }).__offset = ms;
      }, offset);
    },
    go: (query = "") => page.goto(server.base + query, { waitUntil: "load" }),
    see: () =>
      page.evaluate(() => {
        const root = document.documentElement;
        const sky = document.querySelector<HTMLElement>('[data-hub-sky="xmas"]');
        const rows = [...document.querySelectorAll<HTMLInputElement>('input[name="hub-theme"]')].filter((row) => getComputedStyle(row.closest(".hub-picker-row") ?? row).display !== "none");
        const still = sky?.querySelector("img");
        return {
          theme: root.dataset.hubTheme ?? "",
          season: root.dataset.hubSeason ?? "",
          when: root.dataset.when ?? "",
          rows: rows.map((row) => row.value),
          place: sky?.dataset.townPlace ?? "",
          live: sky?.querySelector("canvas[data-voyage][data-shown]") !== null && sky?.querySelector("canvas[data-voyage][data-shown]") !== undefined,
          still: still?.complete && still.naturalWidth > 0 ? (still.getAttribute("src") ?? "").split("/").pop() ?? "" : "",
          failed: sky?.dataset.sceneFailed ?? "",
          clock: document.querySelector("[data-hub-clock]")?.textContent ?? "",
          startTop: Math.round((document.querySelector(".hub-start:not([hidden]), .resume-card:not([hidden])")?.getBoundingClientRect().top ?? 0) + scrollY),
          wide: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          high: innerHeight,
        };
      }),
    show: (visible: boolean) =>
      page.evaluate((on: boolean) => {
        Object.defineProperty(document, "hidden", { configurable: true, get: () => !on });
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (on ? "visible" : "hidden") });
        document.dispatchEvent(new Event("visibilitychange"));
      }, visible),
    async pick(value: string) {
      if (!(await page.$("#hub-theme-picker[data-open]"))) {
        await page.click(".hub-theme-btn");
        await page.waitForSelector("#hub-theme-picker[data-open]");
      }
      await page.evaluate((v: string) => document.querySelector(`input[name="hub-theme"][value="${v}"]`)?.closest("label")?.click(), value);
      await until(() => page.evaluate((v: string) => document.documentElement.dataset.hubTheme === v && !document.documentElement.dataset.hubSwitch, value));
      await sleep(1100);
    },
    /** Presses the switch that holds the scene still, or lets it go on. */
    async hold() {
      await page.click(".hub-theme-btn");
      await page.waitForSelector("#hub-theme-picker[data-open]");
      await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-hub-motion-switch]")].find((control) => control.checkVisibility())?.click());
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("#hub-theme-picker[data-open]"));
    },
    store: () => page.evaluate((a: string, b: string) => [localStorage.getItem(a), localStorage.getItem(b)].join(), OVERRIDE, SEASON),
  };
}
type Seen = Awaited<ReturnType<Awaited<ReturnType<typeof reader>>["see"]>>;
const closed = (s: Seen) => s.theme !== "xmas" && s.season === "" && !s.rows.includes("xmas");

async function gate(): Promise<void> {
  const clocks: string[] = [];
  for (const zone of ["Asia/Bangkok", "Pacific/Honolulu"]) {
    const r = await reader("2026-12-14T23:59:50", { zone });
    await r.go("?theme=xmas");
    check(`14 December 23:59:50: closed, and its address is ignored (${zone})`, closed(await r.see()));
    await r.setClock("2026-12-15T00:00:10");
    await r.go();
    const s = await r.see();
    check(`15 December 00:00:10: open for a reader on automatic, first in the picker (${zone})`, s.theme === "xmas" && s.rows[1] === "xmas" && s.when === "night", JSON.stringify(s));
    await until(async () => (await r.see()).clock !== "");
    clocks.push((await r.see()).clock);
    await r.close();
  }

  check("the header tells the town's hour wherever the reader is", clocks[0] !== "" && clocks[0] === clocks[1], clocks.join(" / "));

  const r = await reader("2026-12-25T12:00:00", { storage: { [OVERRIDE]: "firefly" } });
  await r.go();
  let s = await r.see();
  check("a reader with a theme of their own keeps it and finds the seasonal one first", s.theme === "firefly" && s.rows[1] === "xmas" && s.when === "morning");
  await r.pick("xmas");
  check("choosing it leaves the earlier choice alone", (await r.see()).theme === "xmas" && (await r.store()) === "firefly,xmas", await r.store());
  await r.close();

  const back = await reader("2027-01-02T23:59:40", { storage: { [OVERRIDE]: "firefly", [SEASON]: "xmas" } });
  await back.go();
  check("2 January 23:59:40: still open", (await back.see()).theme === "xmas");
  await sleep(2500);
  await back.show(false);
  await back.skip(30);
  await back.show(true);
  const left = await until(async () => closed(await back.see()), 6000);
  s = await back.see();
  check("after midnight the open page returns to the earlier theme by itself", left && s.theme === "firefly", JSON.stringify(s));
  await back.go("?theme=xmas");
  check("3 January: its address is ignored", closed(await back.see()));
  await back.close();
}

/** How much of the window differs between two pictures, 0 to 1. */
async function changed(r: Awaited<ReturnType<typeof reader>>, wait: number): Promise<number> {
  const shot = () => r.page.screenshot({ encoding: "base64", captureBeyondViewport: false });
  const before = await shot();
  await sleep(wait);
  const after = await shot();
  return r.page.evaluate(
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
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) count++;
      return count / (a.length / 4);
    },
    [before, after],
  );
}

async function town(): Promise<void> {
  const live = await reader("2026-12-24T20:00:00");
  await live.go();
  check("the live town appears", await until(async () => (await live.see()).live, 15_000), JSON.stringify(await live.see()));
  const slot = slotAt(live.now() / 1000);
  let s = await live.see();
  check("it opens on the place of the tour", s.place === tourAt(slot) || s.place === tourAt(slot + 1), `${s.place}, tour ${tourAt(slot)}`);
  check("the first screen belongs to it", s.startTop >= s.high - 8, `the page begins at ${s.startTop} of ${s.high}`);
  await sleep(1500);
  const moved = await changed(live, 2000);
  check("something moves, and most of it rests", moved > 0.0005 && moved < 0.35, `${(moved * 100).toFixed(2)} %`);
  await live.page.screenshot({ path: `${SHOTS}/live.png` });
  const before = s.place;
  const into = (slotAt(live.now() / 1000) + 1) * STAY_S - live.now() / 1000;
  await live.skip(into + 1 + (s.place === tourAt(slot + 1) && s.place !== tourAt(slot) ? STAY_S : 0));
  const next = await until(async () => (await live.see()).place !== before, 12_000);
  await sleep(1500);
  await live.page.screenshot({ path: `${SHOTS}/melting.png` });
  await sleep((MELT_S - 1) * 1000);
  s = await live.see();
  check("after its stay one place melts into the next", next && s.live && s.place === tourAt(slotAt(live.now() / 1000)), `${before} to ${s.place}`);
  await live.page.screenshot({ path: `${SHOTS}/next.png` });
  check("no errors", live.errors.length === 0, live.errors.slice(0, 3).join(" / "));
  await live.close();

  for (const [thai, when] of [["2026-12-26T08:30:00", "morning"], ["2026-12-26T17:30:00", "evening"], ["2027-01-01T00:02:00", "night"]] as const) {
    const r = await reader(thai);
    await r.go();
    const shown = await until(async () => (await r.see()).live, 15_000);
    s = await r.see();
    check(`${thai}: ${when}`, shown && s.when === when && momentAt(r.now()).when === when, s.place);
    await sleep(1200);
    await r.page.screenshot({ path: `${SHOTS}/${when}.png` });
    await r.close();
  }

  const paused = await reader("2026-12-26T20:00:00", { storage: { [MOTION]: "still" } });
  await paused.go();
  check("a paused page shows a still picture", await until(async () => (await paused.see()).still !== "", 8000), JSON.stringify(await paused.see()));
  await sleep(2800);
  check("and nothing on it moves", (await changed(paused, 1500)) === 0);
  await paused.close();

  const again = await reader("2026-12-26T10:00:00");
  await again.go();
  await until(async () => (await again.see()).live, 15_000);
  await again.hold();
  const morning = await until(async () => (await again.see()).still.endsWith("-morning.png"), 8000);
  await again.hold();
  await until(async () => (await again.see()).live, 15_000);
  await again.skip(10 * 3600);
  await again.hold();
  const night = await until(async () => (await again.see()).still.endsWith("-night.png"), 8000);
  check("a second pause shows the town as it is by then", morning && night, (await again.see()).still);
  await again.close();

  const phone = await reader("2026-12-26T20:00:00", { size: parseSize("390x844") });
  await phone.go();
  check("a phone gets still pictures", await until(async () => (await phone.see()).still.endsWith("-night.png"), 8000), JSON.stringify(await phone.see()));
  s = await phone.see();
  check("and no sideways scrolling", !s.wide && !s.live);
  await sleep(2800);
  await phone.page.screenshot({ path: `${SHOTS}/phone.png` });
  await phone.close();

  const plain = await reader("2026-12-26T20:00:00", {
    before: () => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        return kind === "webgl2" ? null : (get as (...parts: unknown[]) => unknown).call(this, kind, ...rest);
      } as typeof get;
    },
  });
  await plain.go();
  check("without WebGL the still pictures stand in", await until(async () => (await plain.see()).still !== "", 12_000), JSON.stringify(await plain.see()));
  await plain.close();

  const patchy = await reader("2026-12-26T20:00:00");
  await patchy.page.setRequestInterception(true);
  const start = slotAt(patchy.now() / 1000);
  const lost = tourAt(start + 1);
  patchy.page.on("request", (request: HTTPRequest) => void (request.url().endsWith(`/${lost}.bin`) ? request.abort() : request.continue()));
  await patchy.go();
  const open = await until(async () => (await patchy.see()).live, 15_000);
  const here = (await patchy.see()).place;
  if (open && here !== lost) {
    const now = patchy.now() / 1000;
    await patchy.skip((slotAt(now) + 1) * STAY_S - now + 1);
    const on = await until(async () => {
      const { place, live: running } = await patchy.see();
      return running && place !== lost && place !== here;
    }, 30_000);
    check("a place that cannot be loaded is left out", on, `${lost} is missing, shows ${(await patchy.see()).place}`);
  }
  await patchy.close();
}

try {
  if (only !== "town") await gate();
  if (only !== "gate") await town();
} finally {
  await browser.close();
  await server.close();
}
const failed = results.filter((ok) => !ok).length;
console.log(`town e2e: ${results.length} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
