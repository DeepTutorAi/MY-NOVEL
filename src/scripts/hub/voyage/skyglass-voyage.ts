// The glass city as a GPU scene (src/plan/hub/voyage-spec.md): a lift that comes down a very tall tower as
// the page scrolls, while a day passes from dawn over the clouds to night at the plaza. The canvas is fixed
// to the window; tower-play.ts ties the scene to the cards and the window buttons.

import { createRng } from "../../_shared/scene-runtime";
import { bus } from "../world/bus";
import { isoWeek, localDay } from "../world/calendar-core";
import { fnv1a } from "../world/geom";
import { getPageModel } from "../world/page-model";
import type { HubSceneHandle } from "../world/types";
import { createDirector, nightAt, nightClock, pickWeather, worldParams, type DirectorEnv, type WorldEventDef } from "../world/world-core";
import { createStageHost, StageError } from "./host";
import { SCREENS } from "./tower-city";
import { dayAt, hex, horizonAt, rideAt, TOWER_WEATHER, weathered, type Horizons, type PageStops, type Rgb } from "./tower-day";
import { FIGURE_ROWS, figureIndex } from "./tower-figures";
import { createPane, type Rect } from "./tower-mist";
import { createMobile, MOBILE_REACH, vaneTint } from "./tower-mobile";
import { loadPlateSet } from "./tower-plates";
import { createTowerPlay, type TowerPlay } from "./tower-play";
import { createTowerRenderer, DECK, FOCAL_CSS, POOL, type TowerLook, type TowerRenderer } from "./tower-renderer";
import { LINES_MAX, PANELS_MAX, RINGS, VANE_FLOATS, VANES_MAX, WORDS } from "./tower-renderer-spec";

const PLATE_BASE = `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}assets/hub/voyage/skyglass/`;
const STEP_KEY = "piichan-novels:tower-step";
/** While nothing much moves, windows and drops need no more than this between two frames. */
const REST_MS = 1000 / 30;
/** Whatever the reader does keeps the full pace this long. */
const AWAKE_S = 1.6;
/** How quickly the lift catches up with the page, per second. */
const FOLLOW = 13;
/** Words that stand on the scene without a panel, and how bright the picture may be behind them: large white letters bear more than small grey ones. */
const WORD_BOXES: readonly (readonly [string, number])[] = [
  [".hub-kicker", 0.07],
  [".hub-title-group h1", 0.15],
  [".hub-title-group > p", 0.078],
  ["#hub-library-title", 0.12],
  [".hub-footer-next", 0.06],
  [".hub-footer-row", 0.055],
];
/** Where boxes of words that are not on the page lie. */
const NOWHERE = -1e4;
const STOREY_M = 3.9;
const SCREEN_TOP = Math.min(...SCREENS.map((t) => t.h));
/** The figures rise this far down the window at most, as shares of its height. */
const FIGURE_BAND = [0.3, 0.6] as const;
const MOBILE_DRAG = 36;
const CAPSULE_S = 11;
const RING_S = 5;
const GLINT_S = 1.5;

type TowerEvent = "signal" | "murmuration" | "liner" | "meteor" | "lift" | "lightning";
const EVENTS: readonly WorldEventDef<TowerEvent>[] = [
  { key: "signal", everyS: 70, durationS: 6, firstAfterS: 9 },
  { key: "murmuration", everyS: 90, durationS: 34, weather: ["clear", "haze", "cloud-sea"], heavy: true, firstAfterS: 14 },
  { key: "liner", everyS: 260, durationS: 40, big: true, firstAfterS: 30 },
  { key: "meteor", everyS: 70, durationS: 1.3, weather: ["clear", "cloud-sea"], firstAfterS: 8 },
  { key: "lift", everyS: 38, durationS: 11, firstAfterS: 12 },
  { key: "lightning", everyS: 34, durationS: 1.7, weather: ["rain"], firstAfterS: 10 },
];
/** Places of the ride where an event can be seen. */
const SEEN: Readonly<Record<TowerEvent, readonly [number, number]>> = {
  signal: [0, 1], murmuration: [0.34, 0.8], liner: [0.4, 1], meteor: [0.76, 1], lift: [0, 1], lightning: [0, 1],
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function mount(root: HTMLElement): HubSceneHandle {
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const asked = worldParams(params);
  const numberParam = (name: string) => {
    const text = params.get(name);
    return text !== null && text.trim() !== "" && Number.isFinite(Number(text)) ? Number(text) : null;
  };
  const now = new Date();
  const seed = Math.trunc(numberParam("seed") ?? fnv1a(`skyglass:${isoWeek(now)}`)) >>> 0;
  /** A place on the page held for pictures without the interface, 0 to 1. */
  const held = numberParam("journey");
  const weather = pickWeather(TOWER_WEATHER, "skyglass", localDay(now), asked.weather);
  // The hour of the city is the reader's place on the page; the clock only chooses which events fit.
  const clock = asked.hour !== null ? nightAt(asked.hour) : nightClock(now);

  const host = createStageHost(root);
  const { canvas, quality } = host;
  root.append(canvas);

  const rng = createRng(seed ^ 0x70e2);
  const pane = createPane(createRng(seed ^ 0x3157));
  const mobile = createMobile(rng);
  const director = createDirector(EVENTS, { seed, force: asked.event });
  const page = getPageModel();
  let renderer: TowerRenderer | null = null;
  let play: TowerPlay | null = null;

  /* ---------------------------------------------------------------- page */

  let pageDirty = true;
  let scroll = window.scrollY;
  const stops: PageStops = { stage: 0, mid: 0, end: 0 };
  const lines0: Horizons = { top: 245, stage: 263, mid: 400, ground: 500, height: 730 };
  const words = new Float32Array(WORDS * 4);
  const wordBoxes = new Float32Array(WORDS * 4);
  const caps = new Float32Array(WORDS);
  const shadow = new Float32Array(4);
  const panels = new Float32Array(PANELS_MAX * 4);
  let tints: Rgb[] = [];
  let mobileAt = { x: 0, y: 0, on: false };
  let openPlaces: Rect[] = [];

  const measure = () => {
    pageDirty = false;
    scroll = window.scrollY;
    const { windows, parts, cards, gutters } = page.getSnapshot();
    const { stage, mid, ground } = windows;
    const h = innerHeight;
    stops.end = Math.max(0, html.scrollHeight - h);
    if (held !== null) scroll = clamp01(held) * stops.end;
    stops.stage = stage.h > 0 ? stage.y + stage.h / 2 - h / 2 : 0;
    stops.mid = mid.h > 0 ? mid.y + mid.h / 2 - h / 2 : 0;
    lines0.height = h;
    // At the top the sun stands free above the first panel; at the stage the plain of clouds fills the strip.
    const first = parts.resume ?? parts.start;
    lines0.top = first ? Math.min(first.y - 18, h * 0.6) : h * 0.34;
    lines0.stage = stage.h > 0 ? Math.min(h * 0.6, Math.max(60, stage.y - Math.max(0, stops.stage) - 22)) : lines0.top;
    lines0.mid = h / 2 + 33;
    lines0.ground = ground.h > 0 ? Math.min(h - 60, Math.max(h * 0.45, ground.y - stops.end + 100)) : h * 0.655;
    mobileAt = { x: stage.x + stage.w / 2, y: stage.y, on: stage.h > 90 && stage.w > 700 };
    tints = cards.slice(0, VANES_MAX).map((card) => vaneTint(hex(card.accent.trim())));

    openPlaces = [stage, mid, ground].filter((r) => r.h > 0);
    pane.resize(innerWidth, h, Math.max(60, gutters.left), []);
    wordBoxes.fill(NOWHERE);
    WORD_BOXES.forEach(([selector, cap], i) => {
      const element = document.querySelector(selector);
      caps[i] = 1;
      if (!element) return;
      const range = document.createRange();
      range.selectNodeContents(element);
      const box = range.getBoundingClientRect();
      if (box.width === 0) return;
      caps[i] = cap;
      wordBoxes.set([box.x, box.y + window.scrollY, box.right, box.bottom + window.scrollY], i * 4);
    });
    const { title } = parts;
    shadow.set([title.x + 120, title.y + title.h * 0.5, 780, 330]);
  };

  /* ---------------------------------------------------------------- state */

  let t = 0;
  let awakeUntil = 0;
  /** The page's place as the lift follows it, and how fast it moves there. */
  let place = window.scrollY;
  let speed = 0;
  let still = false;
  let drawn = false;
  let look: TowerLook | null = null;
  let broken: unknown = null;
  const figure = { index: 0, amount: 0, base: 40, rgb: [1, 0.7, 0.4] as Rgb, slug: "", at: 0 };
  const sites: [number, number, number, number] = [1, 1, 0.74, 0.74];
  const capsule = { at: -0.42, to: 1.15, clock: 14, flare: 0 };
  const glint: [number, number, number, number] = [0, 0, 9, 0];
  const rings = new Float32Array(RINGS * 4);
  let nextRing = 0;
  const vaneRows = new Float32Array(VANES_MAX * VANE_FLOATS);
  const lineRows = new Float32Array(LINES_MAX * 8);
  const car: [number, number, number, number] = [0, -1, 0, 0];
  let courier: { t: number; y: number } | null = null;
  let weightAt = 0;
  let flock = { x: 0, over: 0, way: 1 };
  let meteor = [0, 0];
  let bolt = 0;
  let shower = 0.8;
  let handAt = 0;

  const wake = () => {
    awakeUntil = t + AWAKE_S;
    if (still) host.redraw();
  };
  const ease = (value: number, to: number, rate: number, dt: number) => (dt === 0 ? to : value + (to - value) * (1 - Math.exp(-rate * dt)));

  const follow = (dt: number) => {
    if (dt === 0 || !drawn) {
      place = scroll;
      speed = 0;
      return;
    }
    // Critically damped, solved exactly, so that no frame rate can make it swing.
    const off = place - scroll;
    const pull = speed + FOLLOW * off;
    const fade = Math.exp(-FOLLOW * dt);
    place = scroll + (off + pull * dt) * fade;
    speed = (speed - FOLLOW * pull * dt) * fade;
  };

  const cardOf = (slug: string) => page.getSnapshot().cards.find((card) => card.slug === slug);

  /** The lowest storey of a figure whose middle stands at this height of the window. */
  const storeyAt = (y: number, horizon: number, eye: number) => {
    const height = eye + ((horizon - y) / FOCAL_CSS) * SCREENS[0].z;
    const base = Math.round(height / STOREY_M - FIGURE_ROWS / 2);
    const [low, high] = eye > DECK[1] - 30 ? [Math.ceil((DECK[1] + 16) / STOREY_M), Math.floor(SCREEN_TOP / STOREY_M) - FIGURE_ROWS - 3] : [2, Math.floor((DECK[0] - 60) / STOREY_M) - FIGURE_ROWS];
    return Math.min(high, Math.max(low, base));
  };
  const drawFigure = (dt: number, horizon: number, eye: number) => {
    const slug = play?.slug ?? "";
    const middle = (base: number) => horizon - (((base + FIGURE_ROWS / 2) * STOREY_M - eye) * FOCAL_CSS) / SCREENS[0].z;
    figure.at = middle(figure.base);
    const lost = figure.amount > 0.05 && Math.abs(figure.at / innerHeight - 0.47) > 0.45;
    if (slug !== figure.slug || lost) {
      figure.amount = ease(figure.amount, 0, 7, dt);
      if (figure.amount > 0.04) return;
      figure.slug = slug;
      const card = slug === "" ? undefined : cardOf(slug);
      if (!card) {
        figure.slug = "";
        figure.amount = 0;
        return;
      }
      figure.index = figureIndex(slug);
      const tint = vaneTint(hex(card.accent.trim()));
      figure.rgb = [mix(1, tint[0], 0.55), mix(0.66, tint[1], 0.6), mix(0.34, tint[2], 0.62)];
      const y = Math.min(FIGURE_BAND[1], Math.max(FIGURE_BAND[0], (card.rect.y + card.rect.h / 2 - scroll) / innerHeight)) * innerHeight;
      figure.base = storeyAt(y, horizon, eye);
    }
    if (figure.slug !== "") figure.amount = ease(figure.amount, 1, 1.9, dt);
  };

  /* ---------------------------------------------------------------- one frame */

  const compose = (dt: number): TowerLook => {
    follow(dt);
    const ride = rideAt(place, stops);
    shower = weather === "rain" ? 0.62 + 0.38 * Math.sin(t * 0.07 + 1) : 0;
    const day = weathered(dayAt(ride), weather, shower);
    const horizon = horizonAt(ride, lines0);
    play?.step(t, ride);
    const read = play?.read ?? 0;
    day.night = [day.night[0], Math.min(0.62, day.night[1] * (0.86 + 0.5 * read)), day.night[2], day.night[3]];

    const env: DirectorEnv = { visible: () => true, phase: clock.phase, weather, tier: quality().tier === "full" ? 0 : 1 };
    if (dt > 0) {
      for (const { key } of director.step(t, dt, env)) {
        if (key === "murmuration") flock = { x: innerWidth * (0.2 + 0.6 * rng()), over: 70 + 70 * rng(), way: rng() < 0.5 ? -1 : 1 };
        if (key === "meteor") meteor = [(rng() - 0.5) * 0.9, 0.2 + 0.16 * rng()];
        if (key === "lift") car[1] = rng() < 0.5 ? -1 : 1;
      }
    }
    const progress = (key: TowerEvent) => {
      const p = director.progress(key, t);
      return p >= 0 && (asked.event === key || (ride >= SEEN[key][0] && ride <= SEEN[key][1])) ? p : -1;
    };

    drawFigure(dt, horizon, day.eye);
    for (const i of [0, 1] as const) {
      const level = play?.site(i) ?? 1;
      sites[i] = ease(sites[i], level, 2.2, dt);
      // The work lights climb floor by floor while its card is looked at.
      sites[2 + i] = ease(sites[2 + i], level > 1.2 ? 1.25 : level < 0.8 ? 0.5 : 0.74, 0.9, dt);
    }

    // The capsule keeps its own timetable until somebody calls it.
    capsule.clock -= dt;
    if (Math.abs(capsule.at - capsule.to) < 0.004 && capsule.clock <= 0) {
      capsule.clock = 24 + 20 * rng();
      capsule.to = capsule.at > 0 ? -1.15 : 1.15;
    }
    if (dt === 0) capsule.at = Math.max(-0.8, Math.min(0.8, capsule.at));
    else capsule.at += Math.sign(capsule.to - capsule.at) * Math.min(Math.abs(capsule.to - capsule.at), (dt * 2.3) / CAPSULE_S);

    capsule.flare = Math.max(0, capsule.flare - dt / 1.6);

    glint[2] += dt;
    glint[3] = glint[2] < GLINT_S && dt > 0 ? smooth(0, 0.1, glint[2]) * (1 - glint[2] / GLINT_S) : 0;
    for (let i = 0; i < RINGS; i += 1) {
      rings[i * 4 + 2] += dt;
      rings[i * 4 + 3] = rings[i * 4 + 2] < RING_S && rings[i * 4 + 3] > 0 ? 1 - smooth(RING_S * 0.45, RING_S, rings[i * 4 + 2]) + 0.001 : 0;
    }

    let lineCount = 0;
    let vaneCount = 0;
    // It hangs in the page's window and is dragged along a little when the page runs.
    const top = mobileAt.y - scroll - Math.min(MOBILE_DRAG, Math.max(-MOBILE_DRAG, (place - scroll) * 0.2));
    const cards = page.getSnapshot().cards.slice(0, VANES_MAX);
    const slug = play?.slug ?? null;
    mobile.step(t, dt, slug === null ? -1 : cards.findIndex((card) => card.slug === slug), cards);
    if (mobileAt.on && top > -MOBILE_REACH && top < innerHeight + 60) {
      vaneCount = mobile.write(vaneRows, mobileAt.x, top, cards, tints);
      lineCount = mobile.lines(lineRows, 0, mobileAt.x, top, vaneCount);
    }
    const line = (x0: number, y0: number, x1: number, y1: number, tone: Rgb, width: number) => {
      if (lineCount >= LINES_MAX) return;
      lineRows.set([x0, y0, x1, y1, tone[0], tone[1], tone[2], width], lineCount * 8);
      lineCount += 1;
    };
    const ring = ringAt(ride);
    const birds = progress("murmuration");
    if (birds >= 0) drawFlock(birds, horizon, line);
    const liner = progress("liner");
    if (liner >= 0) drawLiner(liner, ring, horizon, line);

    // What runs on the cables beside the pane: a counterweight while the lift falls, another lift now and then, a courier of light.
    weightAt += Math.abs(speed) * dt;
    const passing = progress("lift");
    car[2] = 0;
    if (courier) {
      courier.t += dt;
      const p = courier.t / 1.5;
      if (p >= 1) courier = null;
      else car.splice(0, 4, mix(-40, courier.y, smooth(0, 1, p)), car[1], 1, 2.6);
    } else if (passing >= 0) car.splice(0, 4, mix(innerHeight + 70, -70, passing), car[1], 1, 0.35 + 0.9 * day.night[2]);
    else if (Math.abs(speed) > 700 && weightAt > 2600) {
      weightAt = 0;
      counter = { y: speed > 0 ? innerHeight + 60 : -60, way: speed > 0 ? -1 : 1 };
    }
    if (counter && car[2] === 0) {
      counter.y += counter.way * Math.max(900, Math.abs(speed) * 1.6) * dt;
      if (counter.y < -80 || counter.y > innerHeight + 80) counter = null;
      else car.splice(0, 4, counter.y, car[1], 2, 0);
    }

    const fall = progress("meteor");
    const flash = progress("lightning");
    bolt = flash < 0 ? 0 : 0.16 * Math.max(Math.exp(-(((flash - 0.12) / 0.07) ** 2)), 0.6 * Math.exp(-(((flash - 0.5) / 0.16) ** 2)));

    WORD_BOXES.forEach((_, i) => {
      words[i * 4] = wordBoxes[i * 4];
      words[i * 4 + 1] = wordBoxes[i * 4 + 1] - scroll;
      words[i * 4 + 2] = wordBoxes[i * 4 + 2];
      words[i * 4 + 3] = wordBoxes[i * 4 + 3] - scroll;
    });
    const shade = shadowNow;
    shade.set(shadow);
    shade[1] -= scroll;

    if (dt > 0) {
      if (weather === "rain") pane.resize(innerWidth, innerHeight, paneSide(), visiblePlaces());
      pane.step(dt, day.play[2], weather === "rain" ? shower : Math.max(0, day.play[3] - 0.55) * 1.7);
    } else pane.step(0, 0, 0);

    // Sunlight stays on the ring all night; the Earth's shadow only creeps up it from the left.
    const late = smooth(0.4, 0.7, ride);
    const lit = [0.95, mix(0.8, 0.66, late), mix(0.68, 0.44, late), mix(-0.8, 0.03, smooth(0.66, 1, ride))];
    return {
      t, ride, day, horizon, rain: shower, lightning: bolt, ring, ringLit: lit,
      fall: fall < 0 ? [0, 0, 0, 1] : [meteor[0] + 0.3 * fall, meteor[1] - 0.2 * fall, fall, 0.13],
      signal: progress("signal"), figure, glint, sites, capsule: capsule.at, flare: capsule.flare ** 2, lowClouds: weather === "cloud-sea" ? 1 : 0,
      vanes: vaneRows, vaneCount, lines: lineRows, lineCount, rings, car, travel: place * 1.6,
      panels, panelCount: placePanels(dt), words, caps, shadow: shade, pane,
    };
  };
  const shadowNow = new Float32Array(4);
  let counter: { y: number; way: number } | null = null;

  const paneSide = () => Math.max(60, page.getSnapshot().gutters.left);
  const visiblePlaces = (): Rect[] => openPlaces.map((r) => ({ x: r.x, y: r.y - scroll, w: r.w, h: r.h })).filter((r) => r.y < innerHeight && r.y + r.h > 0);

  /** The page's opaque panels, a little smaller than they are: what they hide is not drawn, and a late frame must not show it. */
  const placePanels = (dt: number): number => {
    if (held !== null) return 0;
    const run = dt > 0 ? Math.abs(speed) * dt : 0;
    const inset = 26 + 3.2 * run;
    if (inset > 130) return 0;
    let count = 0;
    for (const r of page.getSnapshot().cover) {
      if (r.w * r.h < 60_000 || count >= PANELS_MAX) continue;
      const [y0, y1] = [r.y - scroll + inset, r.y + r.h - scroll - inset];
      if (y1 - y0 < 40 || y1 < 0 || y0 > innerHeight) continue;
      panels.set([r.x + 26, y0, r.x + r.w - 26, y1], count * 4);
      count += 1;
    }
    return count;
  };

  /** The orbital ring in the picture plane: an arch over the title at dawn, wide over the whole city at night. */
  const ringAt = (ride: number): [number, number, number, number] => {
    const k = ride * ride;
    return [mix(-0.1855, 0, k), 0, mix(0.3614, 0.6084, k), mix(0.181, 0.3253, k)];
  };
  const project = (x: number, y: number, horizon: number): [number, number] => [innerWidth / 2 + x * FOCAL_CSS, horizon - y * FOCAL_CSS];

  type Line = (x0: number, y0: number, x1: number, y1: number, tone: Rgb, width: number) => void;
  const DARK: Rgb = [0.12, 0.13, 0.2];
  const drawFlock = (p: number, horizon: number, line: Line) => {
    const cx = flock.x + flock.way * (p - 0.5) * innerWidth * 0.9 + 60 * Math.sin(p * 9);
    const cy = horizon - flock.over + 46 * Math.sin(p * 7.3) - 40 * p;
    const seen = smooth(0, 0.08, p) * (1 - smooth(0.92, 1, p));
    for (let i = 0; i < 34; i += 1) {
      const a = i * 2.399 + p * 16;
      const r = 8 + 62 * Math.sqrt(((i * 7) % 34) / 34) * (0.7 + 0.5 * Math.sin(p * 21 + i * 0.4));
      const [x, y] = [cx + Math.cos(a) * r * 1.5, cy + Math.sin(a * 1.13) * r * 0.55];
      const wing = 2.1 + 1.1 * ((i * 5) % 7) * 0.2;
      const flap = Math.sin(t * 13 + i * 1.9) * wing * 0.8;
      line(x - wing, y - flap, x, y, DARK, 1.1 * seen);
      line(x, y, x + wing, y - flap, DARK, 1.1 * seen);
    }
  };
  const drawLiner = (p: number, ring: readonly number[], horizon: number, line: Line) => {
    // It comes down beside the shelf, where the sky is open.
    const { shell } = page.getSnapshot();
    const x = Math.min(0.9 * (ring[0] + ring[2]), (shell.x + shell.w + 26 - innerWidth / 2) / FOCAL_CSS);
    const top = ring[3] * Math.sqrt(Math.max(0, 1 - ((x - ring[0]) / ring[2]) ** 2));
    const seen = smooth(0, 0.06, p) * (1 - smooth(0.93, 1, p));
    const [px, y0] = project(x, top, horizon);
    const [, y1] = project(x, 0.01, horizon);
    line(px, y0, px, y1, [0.10 * seen, 0.11 * seen, 0.13 * seen], -0.9);
    const y = mix(y0, y1, smooth(0, 1, p));
    line(px, y - 5, px, y + 5, [1.5 * seen, 1.2 * seen, 0.85 * seen], -2.6);
    line(px, y - 13, px, y - 7, [0.35 * seen, 0.27 * seen, 0.18 * seen], -1.4);
  };

  /* ---------------------------------------------------------------- input */

  const answer = (x: number, y: number) => {
    wake();
    if (!look) return;
    // The water takes rings; sky and city send a glint over the glass, and the windows answer.
    const drop = (y - look.horizon) / FOCAL_CSS;
    const far = drop > 0 ? look.day.eye / drop : Infinity;
    if (look.day.eye < 60 && far > POOL[0] && far < POOL[1]) {
      if (host.still) return;
      rings.set([((x - innerWidth / 2) / FOCAL_CSS) * far, -far, 0, 1], nextRing * 4);
      nextRing = (nextRing + 1) % RINGS;
      return;
    }
    glint[0] = x;
    glint[1] = y;
    glint[2] = 0;
    play?.glint(t);
  };

  play = createTowerPlay(page, bus, {
    swing(at, side) {
      wake();
      mobile.push(at && { x: at.x - mobileAt.x, y: at.y - (mobileAt.y - scroll) }, side);
    },
    callCapsule(at) {
      wake();
      if (still) {
        capsule.at = capsule.at > 0 ? -0.5 : 0.5;
        return;
      }
      // The garden lamps flare every time; a capsule that is out of sight comes over the bridge.
      capsule.flare = 1;
      if (at) glint.splice(0, 3, at.x, at.y, 0);
      if (Math.abs(capsule.at) < 1) return;
      capsule.at = Math.sign(capsule.at) * 1.04;
      capsule.to = capsule.at > 0 ? -1.15 : 1.15;
      capsule.clock = 26;
    },
    spin(slug) {
      wake();
      mobile.spin(page.getSnapshot().cards.findIndex((card) => card.slug === slug));
    },
    flash(slug, y) {
      wake();
      mobile.flash();
      const card = cardOf(slug);
      car[1] = card && card.rect.x + card.rect.w / 2 > innerWidth / 2 ? 1 : -1;
      courier = { t: 0, y: Math.min(innerHeight + 60, Math.max(40, y)) };
    },
  });
  host.onEnd(bus.on("hub:attention", wake));

  addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || still) return;
      wake();
      pane.hand(event.clientX, event.clientY, Math.min(0.2, (event.timeStamp - handAt) / 1000));
      handAt = event.timeStamp;
    },
    host.listen,
  );
  html.addEventListener("pointerleave", () => pane.lift(), host.listen);
  addEventListener(
    "click",
    (event) => {
      const hit = event.target as Element | null;
      if (host.modalOpen || hit?.closest("a, button, input, select, textarea, label, summary, dialog, [role], [tabindex]")) return;
      answer(event.clientX, event.clientY);
    },
    host.listen,
  );
  addEventListener(
    "scroll",
    () => {
      if (held === null) scroll = window.scrollY;
      awakeUntil = t + AWAKE_S;
    },
    host.listen,
  );

  const draw = (dt: number): boolean => {
    if (broken) throw broken;
    if (!renderer) return false;
    if (pageDirty) measure();
    still = dt === 0;
    t += dt;
    look = compose(dt);
    drawn = true;
    renderer.render(look, dt);
    return true;
  };

  return host.open({
    key: "skyglass",
    flag: "__skyglassBgInitialized",
    stepKey: STEP_KEY,
    followsPage: true,
    layout() {
      pageDirty = true;
    },
    async build(gpu, signal) {
      let set: Awaited<ReturnType<typeof loadPlateSet>>;
      const listed = loadPlateSet(PLATE_BASE, signal);
      listed.catch(() => {}); // thrown below
      const made = await createTowerRenderer(gpu, signal).catch((error: unknown) => {
        throw new StageError("shader", error);
      });
      try {
        set = await listed;
      } catch (error) {
        throw new StageError("plates", error);
      }
      renderer = made;
      // Sky and towers stand at once; clouds and the pieces from Blender come in behind them.
      made.furnish(set, PLATE_BASE, signal).then(
        () => host.redraw(),
        (error: unknown) => {
          // Without its clouds this is not the scene: the next frame gives way to the drawn one.
          if (!signal.aborted) broken = error;
          host.redraw();
        },
      );
      return {
        resize(width, height, { scale, tier }) {
          made.resize(width, height, { w: root.clientWidth, h: root.clientHeight, gutter: paneSide() }, scale, tier === "full");
        },
        draw,
        gpuMs: made.gpuMs,
        dispose: made.dispose,
      };
    },
    restMs: () => (t > awakeUntil && Math.abs(speed) < 4 && !mobile.moving && courier === null ? REST_MS : 0),
    rest() {
      still = true;
      play?.rest();
    },
    dispose() {
      play?.dispose();
    },
  });
}
