// One body of golden silk light behind the home page as a GPU scene (src/plan/hub/voyage-spec.md): thousands of
// strands that change from form to form as the page scrolls. The silk stays in the window, so the change
// happens before the reader's eyes; pool, loom and shore scroll with the page. The canvas itself lies on the
// page, so those three never slip against the cards. ConstellationBackground.astro mounts this on wide screens.

import { bus } from "../world/bus";
import { isoWeek, localDay, meteorShower } from "../world/calendar-core";
import { fnv1a } from "../world/geom";
import { getPageModel } from "../world/page-model";
import type { CardInfo, HubEventMap, HubSceneHandle } from "../world/types";
import { createDirector, nightAt, nightClock, pickWeather, worldParams, type DirectorEnv, type WorldEventDef } from "../world/world-core";
import { createRng } from "../../_shared/scene-runtime";
import { figureFor, litStars } from "../library-book";
import { cometNight, SHOOTING_STAR_MAX_S, SHOOTING_STAR_MIN_S } from "../lightfall-core";
import { breathe } from "./gl-core";
import { createStageHost, StageError } from "./host";
import { createPageCanvas } from "./page-canvas";
import { loadImages } from "./plates";
import { buildOrder, canStand, followJourney, journeyAt, layoutSilk, legOf, looseEnds, sameForms, scrollRate, SILK_WEATHER, silkNight, TURNS, voiceOf, type SilkLayout } from "./silk-core";
import { makeForms, type Maker } from "./silk-maker";
import type { SilkDelivery } from "./silk-worker";
import { clamp, hash, mix, smooth } from "./silk-math";
import { createSilkPlay, type SilkPlay } from "./silk-play";
import { createSilkRenderer, MARK_STRIDE, MAX_MARKS, RING_SLOTS, type SilkLook, type SilkRenderer } from "./silk-renderer";
import { CLOTH, clothEdges, FORM_COUNT, fromBottom, GUIDE_POINTS, LOCKS, moonOf, THREAD_LOCK, WOVEN } from "./silk-shape";
import { clickStar, nearestStar, readThreads, starCatalogue, starPlace, starPull, STARS_KEY, type Sky } from "./silk-stars";
import { createWhale, JOINTS, onWater, seen, WHALE_PX, whalePoint, type Splash } from "./silk-whale";

const SKY = `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}assets/hub/voyage/constellation/sky.avif`;
const STEP_KEY = "piichan-novels:voyage-step:constellation";
/** While nobody acts, breath and dust need no more than this between two frames. */
const REST_MS = 1000 / 30;
/** Whatever the reader does keeps the full pace this long. */
const AWAKE_S = 1.2;
/** A string swings this long. */
const SWING_S = 3.4;
/** Words that stand on the scene without a panel of their own, and the room around them. */
const WORDS = [".hub-title-group", "#hub-library-title", ".hub-kicker", ".hub-footer-next", ".hub-footer-row"];
const WORDS_ROOM = 10;
/** How far from a star a click still means it, and from where it feels the pointer. */
const STAR_REACH = 22;
const STAR_PULL = 90;
/** How close to a strand a tap plucks it. */
const SILK_REACH = 52;
/** Px a plucked string swings out at most, for the fastest pointer. */
const PLUCK_PX = 15;
const TAP_PX = 22;
const RING_S = 4;
/** Share of a strand a bead runs down in a second; the same as in line.vert.glsl. */
const BEAD_RUN = 0.3;
const SHUTTLE_S = 1.5;
const FLIGHT_S = 2.6;
/** Where the four small figures lie in the pool: from its middle, and below it. */
const POOL_FIGURES = [-332, -152, 152, 332] as const;
const POOL_FIGURE_Y = 88;
/** The whale's back lies this far below its place on the water. */
const BACK_PX = 44;
/** Scrolled further than this, the whale dives. */
const HOME_PX = 34;
/** It leaps once, some time after the page has opened. */
const LEAP_AFTER_S = 30;
/** Small stars on its flank: along the body, up from its middle; and which are joined. */
const FLANK = [[0.3, 0.036], [0.37, 0.05], [0.43, 0.03], [0.5, 0.044], [0.56, 0.02], [0.47, 0.002], [0.65, 0.026]] as const;
const FLANK_TIES = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [4, 6]] as const;
const DROP_S = 2.4;
const GOLD = [1, 0.6, 0.26] as const;
const PEARL = [1, 0.84, 0.58] as const;

type SilkEvent = "draught" | "lightning";
const EVENTS: readonly WorldEventDef<SilkEvent>[] = [
  { key: "draught", everyS: 70, durationS: 5, firstAfterS: 20 },
  { key: "lightning", everyS: 16, durationS: 1.6, weather: ["storm"], firstAfterS: 6 },
];



export function mount(root: HTMLElement): HubSceneHandle | null {
  const track = root.parentElement?.querySelector<HTMLElement>("[data-hub-track]");
  if (!track) return null;
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const asked = worldParams(params);
  const now = new Date();
  const seedText = params.get("seed");
  const seed = Math.trunc(seedText !== null && Number.isFinite(Number(seedText)) ? Number(seedText) : fnv1a(`silk:${isoWeek(now)}`)) >>> 0;
  const weather = pickWeather(SILK_WEATHER, "constellation", localDay(now), asked.weather);
  const readClock = () => (asked.hour !== null ? nightAt(asked.hour) : nightClock(new Date()));
  const showers = meteorShower(now) !== null || asked.event === "meteor";
  const visit = asked.event === "comet" ? 2 : cometNight(now);

  const host = createStageHost(root);
  const { canvas } = host;
  track.append(canvas);
  const sheet = createPageCanvas(canvas, root);
  const rng = createRng(seed ^ 0x51f3);
  const director = createDirector(EVENTS, { seed, force: asked.event });
  const page = getPageModel();
  const stars = starCatalogue();

  let renderer: SilkRenderer | null = null;
  let play: SilkPlay | null = null;
  let maker: Maker | null = null;
  let broken: { error: unknown } | null = null;
  /** Forms that arrived before there was anything to draw them with. */
  const waiting: SilkDelivery[] = [];

  /* ---------------------------------------------------------------- the page */

  let scroll = window.scrollY;
  /** Page y of the canvas's top edge. */
  let top = 0;
  let pageDirty = true;
  let wordsDirty = true;
  let silk: SilkLayout | null = null;
  let built: SilkLayout["form"] | null = null;
  let rows: { y: number; h: number }[] = [];
  const wordBoxes = new Float32Array(WORDS.length * 4);
  const words = new Float32Array(WORDS.length * 4);
  const ready: boolean[] = Array.from({ length: FORM_COUNT }, () => false);
  const guides: (Float32Array | null)[] = Array.from({ length: FORM_COUNT }, () => null);

  const measure = () => {
    pageDirty = false;
    wordsDirty = true;
    sheet.measure();
    const { cards, windows, shell } = page.getSnapshot();
    const spans = new Map<number, { y: number; h: number; kind: string }>();
    for (const card of cards) {
      const y = Math.round(card.rect.y / 8);
      if (!spans.has(y)) spans.set(y, { y: card.rect.y, h: card.rect.h, kind: card.kind });
    }
    const all = [...spans.values()].sort((a, b) => a.y - b.y);
    rows = all.filter((row) => row.kind !== "upcoming");
    const next = layoutSilk({
      w: root.clientWidth,
      h: root.clientHeight,
      pageHeight: html.scrollHeight,
      column: [shell.x, shell.x + shell.w],
      stage: windows.stage,
      mid: windows.mid,
      rows,
      coming: all.find((row) => row.kind === "upcoming") ?? null,
    });
    silk = next;
    if (built && sameForms(built, next.form)) return;
    built = next.form;
    waiting.length = 0;
    maker?.stop();
    maker = makeForms(
      { layout: next.form, forms: buildOrder(journeyAt(scroll, next.turns)) },
      (delivery) => (renderer ? take(delivery) : waiting.push(delivery)),
      (error) => {
        // Without its forms this is not the scene: the next frame gives way to the drawn one.
        broken = { error };
        host.redraw();
      },
    );
  };
  const take = ({ form, built: made }: SilkDelivery) => {
    renderer?.setForm(form, made);
    guides[form] = made.guides;
    ready[form] = true;
    // A form further along the page changes nothing the reader can see.
    if (silk && Math.abs(form - journeyAt(scroll, silk.turns)) < 1) wake(1);
  };

  const placeWords = () => {
    wordsDirty = false;
    wordBoxes.fill(0);
    WORDS.forEach((selector, i) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      if (!box || box.width === 0) return;
      wordBoxes.set([box.x + box.width / 2, box.y + scroll + box.height / 2, box.width / 2 + WORDS_ROOM, box.height / 2 + WORDS_ROOM], i * 4);
    });
  };

  /* ---------------------------------------------------------------- state */

  let t = 0;
  /** Reduced motion or a pause: no time passes, so nothing may begin that needs time to end. */
  let still = false;
  /** While the scene stands still, things are where they end up. */
  const ease = (value: number, to: number, rate: number, dt: number) => (still ? to : value + (to - value) * (1 - Math.exp(-rate * dt)));
  let awakeUntil = 0;
  let shown = -1;
  let clock = readClock();
  let clockAt = 0;
  /** `free`: over the scene and no button or link of the page. */
  const pointer = { x: 0, y: 0, lastX: 0, lastY: 0, on: false, moved: false, free: true };
  let tap: { x: number; y: number; force: number } | null = null;
  let beadAt = -1;
  /** Rings on the water: css px across, page y, when they began, strength. */
  const rings: { x: number; y: number; at: number; force: number }[] = [];
  const wave = { at: -100, force: 0 };
  const twist = { at: [0, 0], speed: [0, 0] };
  const shine = [1, 1];
  const taut = [0, 0];
  const flash = [0, 0];
  const woven = [WOVEN, WOVEN];
  /** Rows the reader wove by hand, which come undone again later. */
  const extra = [0, 0];
  const shuttle = { at: -100, side: 1 };
  const koi = { x: 0, y: 0, toX: 0, toY: 0, until: 0 };
  let flight: { at: number; from: { x: number; y: number }; last: { x: number; y: number }; way: number; card: CardInfo; land: (() => void) | null } | null = null;
  let fade = 1;
  const falls: { at: number; for: number; x: number; y: number; dx: number; dy: number }[] = [];
  let nextFall = 1.5;
  let nextShower = 3;
  let sky: Sky = { threads: readThreads(stored()), held: -1 };
  let near = { star: -1, pull: 0 };
  const whale = createWhale(rng, asked.event === "leap" ? 6 : LEAP_AFTER_S * (1 + rng()));
  /** Drops of light in the air, from the middle of the window and of the pool. */
  const bursts: { x: number; y: number; at: number; count: number; high: number; wide: number; seed: number }[] = [];
  let scrolledAt = -100;

  function stored(): string | null {
    try {
      return localStorage.getItem(STARS_KEY);
    } catch {
      // Storage is blocked: figures last as long as the page.
      return null;
    }
  }
  const keep = () => {
    try {
      localStorage.setItem(STARS_KEY, JSON.stringify(sky.threads));
    } catch {
      // Storage is blocked or full; see stored.
    }
  };

  const wake = (seconds = AWAKE_S) => {
    awakeUntil = Math.max(awakeUntil, t + seconds);
    host.redraw();
  };

  const poolY = () => (silk ? silk.pool - scroll : 0);
  const shoreY = () => (silk ? silk.shore - scroll : 1e4);
  const skyView = () => ({ w: root.clientWidth, h: root.clientHeight, down: silk ? clamp(scroll / silk.end) : 0 });
  const ringAt = (x: number, windowY: number, force: number, after = 0) => {
    if (rings.length === RING_SLOTS) rings.shift();
    rings.push({ x, y: windowY + scroll, at: t + after, force });
  };
  const inPool = (y: number) => y > poolY() - 46 && y < poolY() + 100;

  /* ---------------------------------------------------------------- where the silk is */

  /** Window place of a lock's middle strand; null while its form is not there. */
  const guideAt = (lock: number, k: number) => {
    if (!silk || shown < 0) return null;
    const { a, b, t: between } = legOf(shown);
    const form = between < 0.5 ? a : b;
    const places = guides[form];
    if (!places) return null;
    const i = (lock * GUIDE_POINTS + k) * 2;
    const x = places[i];
    const y = places[i + 1];
    return { x, y: y - (scroll - silk.homes[form]) * scrollRate(form, x, y, lock % LOCKS, silk.form, THREAD_LOCK), form };
  };

  /** The lock whose middle strand passes nearest to a place, and where along it. */
  const silkNear = (x: number, y: number, reach: number) => {
    let best: { lock: number; k: number } | null = null;
    let least = reach;
    for (let lock = 0; lock < 2 * LOCKS; lock += 1) {
      for (let k = 1; k < GUIDE_POINTS; k += 1) {
        const at = guideAt(lock, k);
        if (!at) return null;
        const away = Math.hypot(at.x - x, at.y - y);
        if (away < least) [best, least] = [{ lock, k }, away];
      }
    }
    return best;
  };

  /** A bead runs down from a pluck and drops into the water, if there is any on its way. */
  const dropFrom = ({ lock, k }: { lock: number; k: number }, force: number) => {
    const start = guideAt(lock, k);
    if (!start || ![0, 1, 5, 6].includes(start.form)) return;
    const water = start.form < 2 ? poolY() - 6 : shoreY() + 66;
    if (start.form === 0 && lock % LOCKS < THREAD_LOCK) return;
    for (let i = k; i < GUIDE_POINTS; i += 1) {
      const at = guideAt(lock, i);
      if (!at || at.y < water) continue;
      ringAt(at.x, at.y, force, (i - k) / (GUIDE_POINTS - 1) / BEAD_RUN);
      wake((i - k) / (GUIDE_POINTS - 1) / BEAD_RUN + 1.5);
      return;
    }
  };

  /* ---------------------------------------------------------------- the whale */

  const waterAt = (x: number, y: number) => onWater(x - root.clientWidth / 2, y - poolY() - BACK_PX);

  const splash = ({ kind, force, ...place }: Splash) => {
    const { x, y } = seen(place);
    if (kind === "ring") return ringAt(root.clientWidth / 2 + x, poolY() + y, force);
    const breath = kind === "breath";
    if (bursts.length > 3) bursts.shift();
    bursts.push({ x, y, at: t, count: breath ? 64 : 34, high: breath ? 128 : 74 * force, wide: breath ? 24 : 66 * force, seed: Math.floor(rng() * 9973) });
  };

  const moveWhale = (dt: number) => {
    const home = scroll < HOME_PX;
    if (still) return whale.rest(home);
    // The first frame after a dialog or another tab takes no time: the whale goes on from where it was.
    if (dt === 0) return;
    const light = home && pointer.on && pointer.free && inPool(pointer.y) ? waterAt(pointer.x, pointer.y) : null;
    for (const event of whale.step(dt, { home, calm: t > scrolledAt + 3 && pointer.free, light })) splash(event);
    if (whale.mode !== "swim" && whale.mode !== "away") awakeUntil = Math.max(awakeUntil, t + 0.5);
  };

  /** How far a window place is from the whale's back. */
  const fromWhale = (x: number, y: number) => {
    if (whale.shown === 0) return Infinity;
    let least = Infinity;
    for (let i = 0; i < JOINTS; i += 1) {
      const at = seen({ x: whale.spine[i * 4], y: whale.spine[i * 4 + 1], z: whale.spine[i * 4 + 2] });
      least = Math.min(least, Math.hypot(root.clientWidth / 2 + at.x - x, poolY() + at.y - y));
    }
    return least / Math.max(whale.shown, 0.01);
  };

  const pluckAt = (x: number, y: number) => {
    tap = { x, y, force: TAP_PX };
    wake(SWING_S);
    const hit = silkNear(x, y, SILK_REACH);
    if (hit) dropFrom(hit, 1);
  };

  /* ---------------------------------------------------------------- one frame */



  /** The page side of the frame: how much light, tension and loose ends each side of the silk has. */
  const cardsNow = (dt: number, leg: ReturnType<typeof legOf>) => {
    const { cards, shell } = page.getSnapshot();
    const middle = shell.x + shell.w / 2;
    const loose: [number, number, number, number] = [0, 0, 0, 0];
    const attended = play?.attended ?? null;
    let spoken: { side: 0 | 1; coming: boolean } | null = null;
    for (const card of cards) {
      const voice = voiceOf({ kind: card.kind, x: card.rect.x + card.rect.w / 2, y: card.rect.y + 4 }, middle, rows);
      const amount = card.kind === "open" ? looseEnds(card.read, card.finished) : 0;
      if (voice.forms.includes(leg.a)) loose[voice.side] = amount;
      if (voice.forms.includes(leg.b)) loose[2 + voice.side] = amount;
      if (card === attended && (voice.forms.includes(leg.a) || voice.forms.includes(leg.b))) spoken = { side: voice.side, coming: card.kind === "upcoming" };
    }
    for (const side of [0, 1] as const) {
      const on = spoken?.side === side;
      flash[side] = Math.max(0, flash[side] - dt / 0.9);
      shine[side] = ease(shine[side], on ? 1.45 : spoken ? (spoken.coming ? 0.5 : 0.8) : 1, 3.2, dt);
      taut[side] = ease(taut[side], on ? 0.75 : 0, 3, dt);
      extra[side] = Math.max(0, extra[side] - dt * 0.004);
      woven[side] = ease(woven[side], Math.min(1, WOVEN + extra[side] + (on && spoken?.coming ? 1 - WOVEN : 0)), 0.9, dt);
    }
    return loose;
  };

  const nightNow = (flashOf: number): [number, number, number, number] => {
    const light = silkNight(clock, weather);
    const strike = flashOf < 0 ? 0 : Math.exp(-flashOf * 7) + 0.7 * Math.exp(-(((flashOf - 0.35) / 0.09) ** 2));
    return [light.stars, light.haze, light.veil, strike];
  };

  const launch = (x: number, y: number, slow = 1) => {
    const lean = x > innerWidth / 2 ? -1 : 1;
    const steep = 0.35 + rng() * 0.3;
    const long = 210 + rng() * 160;
    falls.push({ at: t, for: (0.75 + rng() * 0.45) * slow, x, y, dx: lean * long, dy: long * steep });
    wake(1.2);
  };

  const fallArray = new Float32Array(12);
  const fallLight = new Float32Array(3);
  const stepFalls = (dt: number) => {
    if (dt > 0 && t > nextFall) {
      nextFall = t + SHOOTING_STAR_MIN_S + rng() * (SHOOTING_STAR_MAX_S - SHOOTING_STAR_MIN_S);
      const overTitle = scroll < 80 && rng() < 0.25;
      launch(overTitle ? 60 : rng() * innerWidth, overTitle ? 20 : rng() * innerHeight * 0.45);
      if (overTitle) play?.glint();
    }
    if (dt > 0 && showers && t > nextShower) {
      nextShower = t + SHOOTING_STAR_MIN_S + rng() * (SHOOTING_STAR_MAX_S - SHOOTING_STAR_MIN_S);
      launch(rng() * innerWidth, rng() * innerHeight * 0.6);
    }
    while (falls.length > 0 && t > falls[0].at + falls[0].for) falls.shift();
    fallLight.fill(0);
    falls.slice(-2).forEach((fall, i) => {
      const u = clamp((t - fall.at) / fall.for);
      const x = fall.x + fall.dx * u;
      const y = fall.y + fall.dy * u;
      const tail = Math.min(u, 0.34);
      fallArray.set([x, y, x - fall.dx * tail - Math.sign(fall.dx), y - fall.dy * tail - 1], i * 4);
      fallLight[i] = 0.75 * Math.sin(Math.PI * u) ** 0.6;
    });
    if (visit >= 0) {
      // The visiting comet: a little further along every night, and with the sky while the page scrolls.
      const { w, h, down } = skyView();
      const x = w * (0.945 - 0.012 * visit);
      const y = h * (0.2 + 0.02 * visit - 0.62 * down);
      fallArray.set([x, y, x + 62, y - 176], 8);
      fallLight[2] = 0.3 + 0.03 * Math.sin(t * 0.7);
    }
  };

  const ringArray = new Float32Array(RING_SLOTS * 4);
  const writeRings = () => {
    while (rings.length > 0 && t > rings[0].at + RING_S) rings.shift();
    ringArray.fill(0);
    rings.forEach((ring, i) => ringArray.set([ring.x, ring.y - scroll, Math.max(0, t - ring.at), t < ring.at ? 0 : ring.force], i * 4));
  };

  const marks = new Float32Array(MAX_MARKS * MARK_STRIDE);
  let markCount = 0;
  const mark = (x0: number, y0: number, x1: number, y1: number, color: readonly [number, number, number], light: number, radius: number) => {
    if (markCount >= MAX_MARKS || light <= 0.002) return;
    marks.set([x0, y0, x1, y1, color[0] * light, color[1] * light, color[2] * light, radius], markCount * MARK_STRIDE);
    markCount += 1;
  };
  /** A thread between two places that stops a little short of both. */
  const tie = (ax: number, ay: number, bx: number, by: number, light: number, share = 1) => {
    const long = Math.hypot(bx - ax, by - ay);
    if (long < 12) return;
    const [ux, uy] = [(bx - ax) / long, (by - ay) / long];
    const end = Math.max(6, (long - 5) * share);
    mark(ax + ux * 5, ay + uy * 5, ax + ux * end, ay + uy * end, GOLD, light, 0.5);
  };

  /** The stories' figures lying in the pool, lit as far as each story is read. */
  const markPool = (leg: ReturnType<typeof legOf>) => {
    const still = leg.a === 0 ? 1 : leg.a === 1 ? 1 - smooth(0.2, 0.7, leg.t) : 0;
    if (still <= 0 || !silk) return;
    const { cards } = page.getSnapshot();
    const attended = play?.attended;
    cards.filter((card) => card.kind !== "upcoming").slice(0, POOL_FIGURES.length).forEach((card, i) => {
      const { stars: dots, edges } = figureFor(card.slug);
      const cx = root.clientWidth / 2 + POOL_FIGURES[i];
      const cy = poolY() + POOL_FIGURE_Y;
      const place = ([x, y]: readonly [number, number]) => [cx + x * 62 + y * 8, cy + y * 15 + 0.6 * Math.sin(t * 0.9 + x * 4 + i)] as const;
      const lit = litStars(card.read, card.finished, dots.length);
      // Where the whale passes, the figure sinks into the dark.
      const look = (card === attended ? 1.7 : 1) * still * smooth(52, 120, fromWhale(cx, cy));
      edges.forEach(([from, to]) => tie(...place(dots[from]), ...place(dots[to]), 0.13 * look));
      dots.forEach((dot, n) => {
        const [x, y] = place(dot);
        mark(x, y, x, y, PEARL, (n < lit ? 1.25 : 0.7) * look, 1 + 0.45 * ((n * 0.618) % 1));
      });
    });
  };

  /** The stars on the whale's flank, its wake, and drops of light in the air. */
  const markWhale = (water: number) => {
    const middle = root.clientWidth / 2;
    const { spine } = whale;
    const there = whale.shown * water;
    const at = (place: Parameters<typeof seen>[0]) => {
      const { x, y } = seen(place);
      return [middle + x, poolY() + y] as const;
    };
    if (there > 0) {
      const [right, left] = [whalePoint(spine, 0.5, 0.08, 0.02), whalePoint(spine, 0.5, -0.08, 0.02)];
      const side = right.z > left.z ? 0.082 : -0.082;
      const broad = clamp(Math.abs(right.z - left.z) / (0.16 * WHALE_PX)) ** 2;
      const flank = FLANK.map(([s, up]) => whalePoint(spine, s, side, up));
      const lit = (y: number) => there * broad * Math.min(1, Math.exp(y / 70)) * fade;
      FLANK_TIES.forEach(([a, b]) => tie(...at(flank[a]), ...at(flank[b]), 0.12 * lit(flank[a].y)));
      flank.forEach((star, i) => mark(...at(star), ...at(star), PEARL, (0.75 + 0.35 * ((i * 0.618) % 1)) * lit(star.y), 0.95));
      // Two thin lines run back over the water from where its back touches it.
      const touching = smooth(-22, 0, spine[5 * 4 + 1] + 0.074 * WHALE_PX) * (1 - smooth(20, 60, spine[5 * 4 + 1])) * there * fade;
      for (const hand of [-1, 1]) {
        let last: readonly [number, number] | null = null;
        for (let i = 4; i < 14; i += 1) {
          const [k, wide] = [i * 4, hand * (5 + (i - 4) * 8)];
          const [dx, dz] = [spine[k] - spine[k + 4], spine[k + 2] - spine[k + 6]];
          const long = Math.hypot(dx, dz) || 1;
          const next = at({ x: spine[k] - (dz / long) * wide, y: 0, z: spine[k + 2] + (dx / long) * wide });
          if (last) mark(...last, ...next, PEARL, 0.12 * touching * (1 - (i - 4) / 10), 0.5);
          last = next;
        }
      }
    }
    while (bursts.length > 0 && t > bursts[0].at + DROP_S) bursts.shift();
    for (const burst of bursts) {
      const age = t - burst.at;
      for (let i = 0; i < burst.count; i += 1) {
        const [a, b] = [hash(i, burst.seed), hash(i, burst.seed + 1)];
        const rise = burst.high * (0.45 + 0.75 * a) * age - 62 * age * age;
        if (rise < 0) continue;
        const x = middle + burst.x + burst.wide * (b - 0.5) * 2 * (0.15 + age) ** 0.8;
        const y = poolY() + burst.y - rise;
        mark(x, y, x, y, GOLD, 0.85 * (1 - age / DROP_S) * smooth(0, 0.12, age) * (0.3 + 1.2 * a * b) * water * fade, 0.55 + 0.75 * b);
      }
    }
  };

  /** The reader's own figures, and the star that leans towards the pointer. */
  const markSky = () => {
    const view = skyView();
    const at = (star: number) => starPlace(stars, star, view);
    const inAir = (y: number) => y < shoreY() - 4;
    for (const [a, b] of sky.threads) {
      const from = at(a);
      const to = at(b);
      if (!inAir(from.y) || !inAir(to.y)) continue;
      tie(from.x, from.y, to.x, to.y, 0.42);
      for (const { x, y } of [from, to]) mark(x, y, x, y, PEARL, 0.55, 1);
    }
    if (sky.held >= 0) {
      const from = at(sky.held);
      mark(from.x, from.y, from.x, from.y, PEARL, 1.5 + 0.3 * Math.sin(t * 3), 1.5);
      if (pointer.on && !still) tie(from.x, from.y, pointer.x, pointer.y, 0.16, near.star >= 0 ? 1 : 0.55);
    }
    if (near.star < 0) return;
    const star = at(near.star);
    mark(star.x, star.y, star.x, star.y, PEARL, 1.7 * near.pull, 1.1 + 0.5 * near.pull);
    if (sky.held >= 0) return;
    // A first faint thread feels its way towards it from the star next to it.
    const other = nearestStar(stars, view, star.x, star.y, 260, near.star);
    if (other >= 0) tie(at(other).x, at(other).y, star.x, star.y, 0.2 * near.pull, 0.25 + 0.6 * near.pull);
  };

  /** A thread drawn from a figure to the card the reader looks at. */
  const markCard = (leg: ReturnType<typeof legOf>) => {
    const card = play?.attended;
    if (!card || !silk) return;
    const { shell } = page.getSnapshot();
    const voice = voiceOf({ kind: card.kind, x: card.rect.x + card.rect.w / 2, y: card.rect.y + 4 }, shell.x + shell.w / 2, rows);
    const speaks = voice.forms.includes(leg.t < 0.5 ? leg.a : leg.b);
    const grown = taut[voice.side] / 0.75;
    if (!speaks || grown < 0.05) return;
    const edge = voice.side ? card.rect.x + card.rect.w : card.rect.x;
    const gutter = silk.form.gutter;
    const x0 = voice.side ? root.clientWidth - gutter * 0.42 : gutter * 0.42;
    const y0 = root.clientHeight * 0.42;
    const y1 = clamp(card.rect.y + card.rect.h * 0.3 - scroll, 20, root.clientHeight - 20);
    const steps = 14;
    let px = x0;
    let py = y0;
    for (let i = 1; i <= steps * clamp(grown); i += 1) {
      const u = i / steps;
      const x = mix(x0, edge, u);
      const y = mix(y0, y1, smooth(0, 1, u)) + 26 * Math.sin(Math.PI * u);
      mark(px, py, x, y, GOLD, 0.5 * grown * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)), 0.55);
      [px, py] = [x, y];
    }
  };

  /** The shuttle on its way: how far it is across, and the thread it leaves behind. */
  const shuttleNow = (leg: ReturnType<typeof legOf>): number => {
    const u = (t - shuttle.at) / SHUTTLE_S;
    if (u < 0 || u >= 1 || !silk || (leg.a !== 4 && leg.b !== 4)) return 0;
    const { width } = clothEdges(silk.form);
    // Out to the far edge of the cloth and home again.
    const reach = (width + 60) * Math.sin(Math.PI * smooth(0, 1, u)) * shuttle.side;
    const share = shuttle.side < 0 ? woven[0] : woven[1];
    const y = silk.form.h * mix(CLOTH.top, CLOTH.end, share) - (scroll - silk.homes[4]) + 6;
    const middle = root.clientWidth / 2;
    const color = shuttle.side < 0 ? ([0.62, 0.4, 1] as const) : ([0.4, 0.78, 1] as const);
    mark(middle + shuttle.side * 52, y, middle + reach, y, color, 0.8 * (1 - u), 0.8);
    return reach;
  };

  /** Strands gathered into a comet on its way to a card: where its head is, and how many have joined. */
  const flightNow = (): [number, number, number, number] => {
    if (!flight) return [0, 0, 0, 0];
    const u = (t - flight.at) / FLIGHT_S;
    if (u >= 1) {
      flight = null;
      return [0, 0, 0, 0];
    }
    const { rect } = flight.card;
    const goal = { x: rect.x + rect.w / 2, y: clamp(rect.y - scroll + 4, 30, innerHeight - 40) };
    const go = smooth(0.4, 0.7, u);
    const x = mix(flight.from.x, goal.x, go);
    const y = mix(flight.from.y, goal.y, go) - 120 * Math.sin(Math.PI * go) * (1 - 0.4 * go);
    if (u > 0.7 && flight.land) {
      flight.land();
      flight.land = null;
      const side = goal.x < innerWidth / 2 ? 0 : 1;
      flash[side] = 1;
    }
    const [dx, dy] = [x - flight.last.x, y - flight.last.y];
    if (Math.hypot(dx, dy) > 0.5) flight.way = Math.atan2(dy, dx);
    flight.last = { x, y };
    return [x, y, u < 0.46 ? smooth(0, 0.46, u) : 1 - smooth(0.71, 1, u), flight.way];
  };

  const step = (dt: number, layout: SilkLayout): SilkLook | null => {
    const goal = journeyAt(scroll, layout.turns);
    if (shown < 0) {
      // The first frame waits for the form the reader is at; the others arrive while they look.
      const at = ready.findIndex((is, form) => is && Math.abs(form - goal) < 1);
      if (at < 0) return null;
      shown = canStand(goal, ready) ? goal : at;
    }
    const held = followJourney(shown, goal, ready, dt, (form) => Math.abs(scroll - layout.homes[form]) > innerHeight * 0.7);
    // Forms still missing on the way are passed over in the dark.
    const stuck = Math.abs(held - shown) < 1e-3 && Math.abs(goal - shown) > 0.3 && canStand(goal, ready);
    fade = dt === 0 ? 1 : clamp(fade + (stuck ? -dt : dt) * 3.5);
    shown = stuck && (fade === 0 || dt === 0) ? goal : held;
    const leg = legOf(shown);

    if (t - clockAt > 20) {
      clock = readClock();
      clockAt = t;
    }
    const env: DirectorEnv = { visible: () => true, phase: clock.phase, weather, tier: host.quality().tier === "full" ? 0 : 1 };
    for (const event of dt > 0 ? director.step(t, dt, env) : []) {
      if (event.key === "draught") for (const side of [0, 1]) twist.speed[side] += (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.4);
    }
    for (const side of [0, 1]) {
      twist.speed[side] += (-2.6 * twist.at[side] - 1.5 * twist.speed[side]) * dt;
      twist.at[side] += twist.speed[side] * dt;
    }
    if (t > koi.until) koi.toX = koi.toY = 0;
    koi.x = ease(koi.x, koi.toX, 1.1, dt);
    koi.y = ease(koi.y, koi.toY, 1.1, dt);

    moveWhale(dt);
    const loose = cardsNow(dt, leg);
    stepFalls(dt);
    writeRings();
    near.pull = ease(near.pull, near.star >= 0 && !still ? hoverPull() : 0, 9, dt);
    markCount = 0;
    // The pool's water goes with its silk; what still swims or falls in it goes too.
    const water = leg.a === 0 ? 1 : leg.a === 1 ? 1 - smooth(0.2, 0.8, leg.t) : 0;
    markWhale(water);
    markPool(leg);
    markSky();
    markCard(leg);
    const across = shuttleNow(leg);
    const gather = flightNow();

    let touch: SilkLook["touch"] = null;
    if (tap) {
      touch = { path: [tap.x, tap.y, tap.x, tap.y], reach: SILK_REACH, force: tap.force };
      tap = null;
    } else if (pointer.moved && pointer.on && !still) {
      const run = Math.hypot(pointer.x - pointer.lastX, pointer.y - pointer.lastY);
      if (run > 1 && run < 400) {
        touch = { path: [pointer.lastX, pointer.lastY, pointer.x, pointer.y], reach: 0, force: PLUCK_PX * clamp(run / 26, 0.3, 1) };
        if (t > beadAt) {
          beadAt = t + 0.3;
          const hit = silkNear(pointer.x, pointer.y, 24);
          if (hit) {
            awakeUntil = Math.max(awakeUntil, t + SWING_S);
            dropFrom(hit, 0.55);
          }
        }
      }
    }
    pointer.moved = false;
    pointer.lastX = pointer.x;
    pointer.lastY = pointer.y;

    if (wordsDirty) placeWords();
    words.set(wordBoxes);
    for (let i = 0; i < WORDS.length; i += 1) words[i * 4 + 1] -= scroll;

    const since = t - wave.at;
    const moonAt = moonOf(layout.form);
    const crescent = (leg.a === 2 ? 1 - smooth(0, 0.4, leg.t) : leg.b === 2 ? smooth(0.6, 1, leg.t) : 0) * fade;
    const home = (form: number) => layout.homes[form];
    const sway = (side: number) => twist.at[side] + 0.09 * Math.sin(t * 0.23 + side * 2.1);
    const share = (side: number) => shine[side] * fade * (1 + 1.1 * flash[side] ** 1.5);
    const light = silkNight(clock, weather);
    return {
      t,
      scroll,
      end: layout.end,
      pool: poolY(),
      shore: shoreY(),
      column: [layout.form.gutter, layout.form.w - layout.form.gutter],
      gutter: layout.form.gutter,
      sheet: [top - scroll, sheet.height],
      a: leg.a,
      b: leg.b,
      between: leg.t,
      homes: [home(leg.a), home(leg.b)],
      turn: TURNS[leg.a],
      loose,
      woven: [woven[0], woven[1], (CLOTH.end - CLOTH.top) * layout.form.h, WOVEN],
      twist: [sway(0), sway(1), Math.max(taut[0], flash[0]), Math.max(taut[1], flash[1])],
      koi: [koi.x, koi.y, across, 0],
      gather,
      shine: [share(0), share(1), 0.96 - since * 0.62, since < 1.8 ? wave.force * Math.exp(-since * 1.1) : 0],
      touch,
      night: nightNow(still ? -1 : director.progress("lightning", t)),
      tint: light.tint,
      moon: [root.clientWidth - moonAt.x, moonAt.y - (scroll - home(2)) * 0.12, moonAt.r, crescent],
      rings: ringArray,
      falls: fallArray,
      fallLight,
      marks,
      markCount,
      words,
      whale: whale.shown * water > 0 ? { spine: whale.spine, light: 0.85 * whale.shown * water * fade, beat: whale.beat, fins: whale.fins } : null,
    };
  };

  const draw = (dt: number): boolean => {
    if (broken) throw broken.error;
    if (!renderer) return false;
    if (pageDirty) measure();
    if (!silk) return false;
    t += dt;
    top = sheet.place(scroll);
    const look = step(dt, silk);
    if (!look) return false;
    play?.step(t);
    renderer.render(look);
    return true;
  };

  /* ---------------------------------------------------------------- what the reader does */

  const hoverPull = () => {
    const at = starPlace(stars, near.star, skyView());
    return starPull(Math.hypot(at.x - pointer.x, at.y - pointer.y), STAR_PULL);
  };
  const free = (x: number, y: number) => !page.isCovered(x, y + scroll, 4) && y < shoreY() - 4 && !inPool(y);
  const starAt = (x: number, y: number, reach: number) => {
    const star = nearestStar(stars, skyView(), x, y, reach);
    if (star < 0) return -1;
    const at = starPlace(stars, star, skyView());
    return free(at.x, at.y) ? star : -1;
  };
  const feelStars = () => {
    const star = pointer.on && free(pointer.x, pointer.y) ? starAt(pointer.x, pointer.y, STAR_PULL) : -1;
    if (star === near.star) return;
    near = { star, pull: star < 0 ? near.pull : 0 };
  };

  /** A tap on the open scene. */
  const touchAt = (x: number, y: number) => {
    wake();
    const star = free(x, y) ? starAt(x, y, STAR_REACH) : -1;
    if (star >= 0) {
      const { threads } = sky;
      sky = clickStar(sky, star);
      if (sky.threads !== threads) keep();
      return;
    }
    sky = { ...sky, held: -1 };
    if (still) return;
    if (y > shoreY() + 8) {
      ringAt(x, y, 1.2);
      callKoi(x, y);
      return;
    }
    if (inPool(y)) {
      ringAt(x, y, 1);
      if (Math.abs(x - root.clientWidth / 2) < 440) callWhale(x, y);
    }
    if (silkNear(x, y, SILK_REACH)) return pluckAt(x, y);
    if (!inPool(y)) launch(x, y);
    wake(RING_S);
  };

  const callWhale = (x: number, y: number) => {
    const place = waterAt(x, y);
    if (scroll < HOME_PX) whale.call(place.x, place.z);
  };

  /** The fish leaves its place for a while and comes towards the reader's finger. */
  const callKoi = (x: number, y: number) => {
    const at = { x: root.clientWidth / 2 + 90, y: fromBottom(root.clientHeight, 0.62) };
    const away = Math.hypot(x - at.x, y - at.y) || 1;
    const go = Math.min(96, away);
    koi.toX = ((x - at.x) / away) * go;
    koi.toY = clamp(((y - at.y) / away) * go, -34, 26);
    koi.until = t + 5;
    wake(8);
  };

  play = createSilkPlay(page, bus, {
    tapPool(at) {
      if (still) return;
      ringAt(at?.x ?? root.clientWidth / 2, at?.y ?? poolY(), 1.3);
      Object.assign(wave, { at: t, force: 15 });
      callWhale(at?.x ?? root.clientWidth / 2 + (rng() < 0.5 ? -190 : 190), at?.y ?? poolY() + BACK_PX);
      wake(RING_S);
    },
    twist(side) {
      if (still) return;
      for (const i of [0, 1]) twist.speed[i] += side * 3.4;
      wake(3);
    },
    weave(side) {
      if (still) return;
      Object.assign(shuttle, { at: t, side: side || -shuttle.side });
      const i = shuttle.side < 0 ? 0 : 1;
      extra[i] = Math.min(1 - WOVEN, extra[i] + 0.045);
      wake(3);
    },
    snap(card) {
      if (still) return;
      const { x, w } = card.rect;
      flash[x + w / 2 < root.clientWidth / 2 ? 0 : 1] = 1;
      wake();
    },
    fetch(card, land) {
      if (still) return land();
      // They meet over the pool, or in the middle of the window once the pool has scrolled away.
      const from = { x: root.clientWidth / 2, y: poolY() > 40 ? poolY() - 12 : root.clientHeight * 0.45 };
      flight = { at: t, from, last: from, way: Math.PI / 2, card, land };
      wake(FLIGHT_S + 0.5);
    },
  });

  const onControl = (target: EventTarget | null) =>
    target instanceof Element && target.closest("a, button, input, select, textarea, label, summary, dialog, [role], [tabindex]") !== null;

  addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!pointer.on) [pointer.lastX, pointer.lastY] = [pointer.x, pointer.y];
      pointer.on = true;
      pointer.moved = true;
      pointer.free = !onControl(event.target) || (event.target as Element).closest("[data-hub-hit]") !== null;
      feelStars();
      awakeUntil = Math.max(awakeUntil, t + 0.6);
    },
    host.listen,
  );
  html.addEventListener(
    "pointerleave",
    () => {
      pointer.on = false;
      feelStars();
    },
    host.listen,
  );
  addEventListener(
    "scroll",
    () => {
      scroll = window.scrollY;
      scrolledAt = t;
      feelStars();
      awakeUntil = Math.max(awakeUntil, t + AWAKE_S);
    },
    host.listen,
  );
  addEventListener(
    "click",
    (event) => {
      if (host.modalOpen || onControl(event.target)) return;
      touchAt(event.clientX, event.clientY);
    },
    host.listen,
  );
  host.onEnd(
    bus.on("hub:attention", (_: HubEventMap["hub:attention"]) => wake(2)),
    bus.on("hub:reading", () => {
      pageDirty = true;
      wake();
    }),
  );

  // The forms take longest, so they are begun before anything else.
  measure();
  const handle = host.open({
    key: "constellation",
    flag: "__dynamicCityBgInitialized",
    stepKey: STEP_KEY,
    frame() {
      pageDirty = true;
      return sheet.frame();
    },
    // While it stands still the scene has a picture for every place of the page.
    followsPage: true,
    layout() {
      pageDirty = true;
      wordsDirty = true;
    },
    async build(gpu, signal) {
      let image: ImageBitmap;
      try {
        [image] = await loadImages([SKY], signal);
      } catch (error) {
        throw new StageError("plates", error);
      }
      const made = await createSilkRenderer(gpu, image, stars, signal);
      renderer = made;
      for (const delivery of waiting.splice(0)) {
        take(delivery);
        await breathe();
      }
      return {
        resize: (width, height, quality) => made.resize(width, height, root.clientWidth, root.clientHeight, quality),
        draw,
        gpuMs: made.gpuMs,
        dispose: made.dispose,
      };
    },
    restMs: () => (t > awakeUntil && !flight ? REST_MS : 0),
    rest() {
      // What was half way is over, so the picture that stays is the resting one.
      tap = null;
      flight = null;
      rings.length = 0;
      bursts.length = 0;
      falls.length = 0;
      wave.at = -100;
      shuttle.at = -100;
      Object.assign(koi, { toX: 0, toY: 0, until: 0 });
      for (const side of [0, 1]) twist.at[side] = twist.speed[side] = flash[side] = extra[side] = 0;
      renderer?.settle();
      play?.rest();
    },
    dispose() {
      maker?.stop();
      play?.dispose();
      renderer = null;
    },
  });
  return {
    ...handle,
    start() {
      still = false;
      handle.start();
    },
    stop() {
      still = true;
      handle.stop();
    },
  };
}
