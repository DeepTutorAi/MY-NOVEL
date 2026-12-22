// The night library as a GPU scene (src/plan/hub/voyage-spec.md, section 6): baked pieces lit by live
// candles, standing in the page's own strips and side aisles. The canvas lies on the page and scrolls
// with it, a little larger than the window, so the browser moves it between two frames and nothing
// slips against the cards. PagesStarsBackground.astro mounts this on wide screens.

import { bus } from "../world/bus";
import { isoWeek, localDay } from "../world/calendar-core";
import { fnv1a } from "../world/geom";
import { getPageModel } from "../world/page-model";
import type { HubEventMap, HubSceneHandle } from "../world/types";
import { createDirector, nightAt, nightClock, pickWeather, worldParams, type DirectorEnv, type WorldEventDef } from "../world/world-core";
import { createRng } from "../../_shared/scene-runtime";
import { burstCount } from "../library-book";
import { lightningFlash } from "../library-life";
import { createAir } from "./hall-air";
import { turnOf } from "./hall-ball";
import {
  BALL,
  BALL_RATE,
  FAR_RATE,
  layoutHall,
  LEAF_STRIDE,
  LIGHT_STRIDE,
  MAX_LAMPS,
  MAX_LEAVES,
  MAX_LEVELS,
  MAX_SPARKS,
  MEDALS,
  MODE,
  MOVING_CARDS,
  readHall,
  STRIDE,
  uvOf,
  WALL_TOP,
  WALL_X,
  writeCard,
  type HallLayout,
  type HallSet,
} from "./hall-core";
import { CANDLE, HALL_WEATHER, hallNight } from "./hall-night-core";
import { createHallPlay, type HallPlay } from "./hall-play";
import { createHallRenderer, type HallLook, type HallRenderer } from "./hall-renderer";
import { createStageHost, StageError } from "./host";
import { createPageCanvas, MARGIN } from "./page-canvas";
import { loadImages, loadManifest } from "./plates";

const BASE = `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}assets/hub/voyage/library/`;
const STEP_KEY = "piichan-novels:voyage-step:library";
/** While nothing much moves, candles and dust need no more than this between two frames. */
const REST_MS = 1000 / 30;
/** The reader's own movements keep the full pace this long. */
const AWAKE_S = 1.2;
/** A tap this close to a flame puts it out or lights it; closer where the tap belongs to a button of the page. */
const WICK_REACH = 30;
const WICK_REACH_ON_BUTTON = 13;
const MEDAL_REACH = 60;
/** Words that stand on the scene without a panel of their own, and the room around them. */
const WORDS = [".hub-title-group", "#hub-library-title", ".hub-kicker", ".hub-footer-next", ".hub-footer-row"];
const WORDS_ROOM = 10;
/** The volumes on the ledge belong to the first open stories of the shelf, in its order, and the two books on
    the table to the first coming ones: these are their glow slots. */
const VOLUMES = 4;
const COMING = [9, 11] as const;
const GREAT_BOOK = 10;
/** The great book turns a leaf after this much scrolling past it, and by itself now and then. */
const SCROLL_TURN = 220;
const TURN_S = 1.5;
/** Where the leaf of the great book turns: the foot of its spine and its axes, from the table plate's corner. */
const SPINE = { x: 564, y: 155, across: [132, 0], down: [0, 134], front: [0, -76] } as const;

type HallEvent = "draught" | "starfall" | "librarian" | "lightning";
const EVENTS: readonly WorldEventDef<HallEvent>[] = [
  { key: "draught", everyS: 150, durationS: 3.2, firstAfterS: 25 },
  { key: "starfall", everyS: 240, durationS: 1.6, weather: ["clear"], big: true, firstAfterS: 40 },
  { key: "librarian", everyS: 420, durationS: 34, window: "stage", phases: ["late", "deep", "predawn"], heavy: true, firstAfterS: 30 },
  { key: "lightning", everyS: 45, durationS: 2.5, weather: ["rain"], firstAfterS: 12 },
];

/** A frame that takes no time, as while the scene stands still, shows where things end up. */
const ease = (value: number, to: number, rate: number, dt: number) => (dt === 0 ? to : value + (to - value) * (1 - Math.exp(-rate * dt)));

export function mount(root: HTMLElement): HubSceneHandle | null {
  const track = root.parentElement?.querySelector<HTMLElement>("[data-hub-track]");
  if (!track) return null;
  const html = document.documentElement;
  const asked = worldParams(new URLSearchParams(location.search));
  const now = new Date();
  const seedText = new URLSearchParams(location.search).get("seed");
  const seed = Math.trunc(seedText !== null && Number.isFinite(Number(seedText)) ? Number(seedText) : fnv1a(`library:${isoWeek(now)}`)) >>> 0;
  const weather = pickWeather(HALL_WEATHER, "pages-stars", localDay(now), asked.weather);
  const readClock = () => (asked.hour !== null ? nightAt(asked.hour) : nightClock(new Date()));

  const host = createStageHost(root);
  const { canvas } = host;
  track.append(canvas);
  const sheet = createPageCanvas(canvas, root);

  const rng = createRng(seed ^ 0x1b5a);
  const air = createAir(rng);
  const director = createDirector(EVENTS, { seed, force: asked.event });
  const page = getPageModel();

  let set: HallSet | null = null;
  let renderer: HallRenderer | null = null;
  let hall: HallLayout | null = null;
  let play: HallPlay | null = null;

  /* ---------------------------------------------------------------- the page */

  let top = 0;
  let scroll = window.scrollY;
  let aisle = 0;
  let pageDirty = true;
  let wordsDirty = true;
  const words = new Float32Array(WORDS.length * 4);

  const frame = () => {
    pageDirty = true;
    return sheet.frame();
  };

  const measure = () => {
    pageDirty = false;
    wordsDirty = true;
    sheet.measure();
    if (!set || !renderer) return;
    const { windows, parts } = page.getSnapshot();
    hall = layoutHall(set, { width: sheet.width, height: sheet.pageHeight, stage: windows.stage, mid: windows.mid, heading: parts.libraryHead });
    renderer.setHall(hall, sheet.pageHeight);
    aisle = Math.max(0, sheet.width / 2 - WALL_X);
    air.settle(sheet.pageHeight, aisle);
    lit.length = Math.min(hall.lamps.length, MAX_LEVELS);
    for (let i = 0; i < lit.length; i += 1) lit[i] ??= true;
    for (let i = 0; i < lit.length; i += 1) if (!wasLit) levels[i] = lit[i] ? 1 : 0;
    wasLit = true;
  };

  const placeWords = () => {
    wordsDirty = false;
    words.fill(0);
    WORDS.forEach((selector, i) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      if (!box || box.width === 0) return;
      words.set([box.x + box.width / 2 - sheet.width / 2, box.y + scroll + box.height / 2, box.width / 2 + WORDS_ROOM, box.height / 2 + WORDS_ROOM], i * 4);
    });
  };

  /* ---------------------------------------------------------------- state */

  /** Which candles burn, by lamp of the layout, and how far each has got. */
  const lit: boolean[] = [];
  const levels = new Float32Array(MAX_LEVELS);
  let wasLit = false;
  const lampList = new Float32Array(MAX_LAMPS * 4);
  const glow = new Float32Array(16);
  const moving = new Float32Array(MOVING_CARDS * STRIDE);
  const leaves = new Float32Array(MAX_LEAVES * LEAF_STRIDE);
  const sparks = new Float32Array(MAX_SPARKS * LIGHT_STRIDE);
  const pointer = { x: 0, y: 0, on: false, light: 0 };
  /** Lift, tilt and brightness of the volumes on the ledge. */
  const volumes = Array.from({ length: VOLUMES }, () => ({ lift: 0, tilt: 0, bright: 1 }));
  const ball = { spin: 0.6, speed: 0.05 };
  const turning = { at: -1, next: 4, scrolled: 0 };
  let wave = { at: -100, side: 1 };
  let hush = 0;
  let bookFlare = 0;
  let floorWave = -100;
  let t = 0;
  let awakeUntil = 0;
  let clock = readClock();
  let clockAt = 0;
  let star = { x: 0, y: 0 };

  const wake = (seconds = AWAKE_S) => {
    awakeUntil = Math.max(awakeUntil, t + seconds);
    host.redraw();
  };

  const inSight = (y: number, h = 0) => y + h > scroll && y < scroll + innerHeight;
  const bookAt = () => (hall ? { x: hall.table.x + SPINE.x, y: hall.table.y + SPINE.y - 30 } : null);
  const medalAt = (slot: number) => ({ x: MEDALS[slot].x, y: MEDALS[slot].y + (1 - FAR_RATE) * scroll });
  const turnLeaf = () => {
    if (turning.at < 0) turning.at = t;
  };

  /* ---------------------------------------------------------------- one frame */

  /** The night librarian's lantern, while it passes along the far gallery behind the ledge. */
  const librarian = () => {
    const walk = director.progress("librarian", t);
    if (walk < 0) return null;
    const { stage } = page.getSnapshot().windows;
    return { x: -600 + 1200 * walk, y: stage.y + stage.h * 0.4 + 2.5 * Math.sin(t * 5.2), light: Math.min(1, walk * 12, (1 - walk) * 12) };
  };

  /** The candles in sight for the lamps' map: those on the walls first, then those of the page's strips. */
  const chooseLamps = (dt: number): { count: number; firstStrip: number } => {
    if (!hall) return { count: 0, firstStrip: 0 };
    const from = top - 460;
    const to = top + sheet.height + 460;
    const walls: number[] = [];
    const strips: number[] = [];
    hall.lamps.forEach((lamp, i) => {
      if (i >= lit.length) return;
      const goal = lit[i] ? 1 : 0;
      if (levels[i] !== goal) {
        levels[i] = Math.abs(levels[i] - goal) < 0.004 ? goal : ease(levels[i], goal, goal ? 3.2 : 9, dt);
        wake(0.2);
      }
      if (lamp.kind === "far" || lamp.y < from || lamp.y > to) return;
      (lamp.kind === "wall" ? walls : strips).push(i);
    });
    const middle = top + sheet.height / 2;
    const room = MAX_LAMPS - 2 - strips.length;
    if (walls.length > room) {
      const { lamps } = hall;
      walls.sort((a, b) => Math.abs(lamps[a].y - middle) + Math.abs(lamps[a].x) * 0.5 - Math.abs(lamps[b].y - middle) - Math.abs(lamps[b].x) * 0.5);
      walls.length = Math.max(0, room);
    }
    let count = 0;
    const put = (x: number, y: number, power: number, share: number) => {
      lampList.set([x, y, power, share], count * 4);
      count += 1;
    };
    // The reader's own light, faint: what the pointer passes comes a little out of the dark.
    if (pointer.light > 0.01) put(pointer.x, pointer.y, 0.34 * pointer.light, 1);
    const lantern = librarian();
    if (lantern) put(lantern.x, lantern.y, 1.6 * lantern.light, 1);
    for (const i of walls) {
      const lamp = hall.lamps[i];
      put(lamp.x, lamp.y, lamp.power * (1 + 0.05 * Math.sin(t * 3.1 + i * 2.3) + 0.03 * Math.sin(t * 7.7 + i)), levels[i] * (1 - 0.35 * hush));
    }
    const firstStrip = count;
    const sinceWave = t - floorWave;
    for (const i of strips) {
      const lamp = hall.lamps[i];
      const passing = sinceWave < 3 ? 0.9 * Math.exp(-(((sinceWave * 420 - Math.abs(lamp.x)) / 110) ** 2)) : 0;
      put(lamp.x, lamp.y, lamp.power, levels[i] * (1 + 0.045 * Math.sin(t * 3.4 + i * 1.7) + 0.03 * Math.sin(t * 7.1 + i) + passing) * (1 - 0.3 * hush));
    }
    lampList.fill(0, count * 4);
    return { count, firstStrip };
  };

  const stepVolumes = (dt: number, { volumes: boxes }: HallLayout, { plates }: HallSet, page: HallPlay): number => {
    const pulled = host.still ? -1 : page.pulled(t);
    const attended = page.attendedVolume;
    const sinceWave = t - wave.at;
    volumes.forEach((volume, i) => {
      const wanted = pulled === i ? 24 : attended === i ? 9 : 0;
      const place = wave.side > 0 ? i : VOLUMES - 1 - i;
      const lean = sinceWave < 2.4 ? 0.10 * wave.side * Math.sin(Math.max(0, sinceWave - place * 0.13) * 5.2) * Math.exp(-Math.max(0, sinceWave - place * 0.13) * 2.4) : 0;
      volume.lift = ease(volume.lift, wanted, 5, dt);
      volume.tilt = ease(volume.tilt, lean, 16, dt);
      volume.bright = ease(volume.bright, wanted > 0 ? 1.5 : attended >= 0 ? 0.8 : 1, 4, dt);
      const box = boxes[i];
      const name = `vol${i as 0 | 1 | 2 | 3}` as const;
      writeCard(moving, i, {
        x: box.x, y: box.y - volume.lift, w: box.w, h: box.h, uv: volumeUv[i], sheet: plates[name].s,
        mode: MODE.strip, slot: 1, tilt: volume.tilt, bright: volume.bright,
      });
    });
    return volumes.length;
  };

  const writeFlyers = (first: number): number => {
    if (!set) return first;
    const plate = set.plates.flyers;
    const [w, h] = [plate.css[0] / 8, plate.css[1] / 2];
    let count = first;
    for (const flyer of air.flyers) {
      if (count >= MOVING_CARDS || !inSight(flyer.y - 120 - MARGIN, 240 + 2 * MARGIN)) continue;
      const cell = Math.floor(flyer.beat) % 8;
      writeCard(moving, count, {
        x: flyer.x - (w * 1.2) / 2, y: flyer.y - (h * 1.2) / 2, w: w * 1.2, h: h * 1.2,
        uv: uvOf(set, "flyers", [cell / 8, flyer.kind / 2, (cell + 1) / 8, (flyer.kind + 1) / 2]), sheet: plate.s,
        mode: MODE.wall, tilt: flyer.tilt, bright: 1.15, turned: flyer.heading < 0,
      });
      count += 1;
    }
    return count;
  };

  /** The leaf that turns in the great book, written after the loose ones. */
  const writeTurn = (count: number): number => {
    if (turning.at < 0 || !hall || !set) return count;
    const u = (t - turning.at) / TURN_S;
    if (u >= 1) {
      turning.at = -1;
      turning.next = t + 7 + rng() * 8;
      return count;
    }
    const s = u * u * (3 - 2 * u);
    leaves.set(
      [
        hall.table.x + SPINE.x, hall.table.y + SPINE.y, ...SPINE.across, ...SPINE.down, ...SPINE.front,
        s, 0, 1, 0,
        ...uvOf(set, "leaf"),
        set.plates.leaf.s, 1.5, Math.min(1, u * 14, (1 - u) * 4), 0.5,
      ],
      count * LEAF_STRIDE,
    );
    return count + 1;
  };

  const writeLantern = (count: number): number => {
    const lantern = librarian();
    if (!lantern || count >= MAX_SPARKS) return count;
    sparks.set([lantern.x, lantern.y, 3.1, 0, 1, 0.66, 0.3, 2.2 * lantern.light, 3, 1, 0, 0], count * LIGHT_STRIDE);
    return count + 1;
  };

  const draw = (dt: number): boolean => {
    if (!renderer || !set) return false;
    if (pageDirty) measure();
    if (!hall || !play) return false;
    if (wordsDirty) placeWords();
    top = sheet.place(scroll);
    t += dt;
    if (t - clockAt > 20) {
      clock = readClock();
      clockAt = t;
    }
    const night = hallNight(clock, weather);

    const { windows } = page.getSnapshot();
    const env: DirectorEnv = { visible: (name) => inSight(windows[name].y, windows[name].h), phase: clock.phase, weather, tier: host.quality().tier === "full" ? 0 : 1 };
    for (const event of dt > 0 ? director.step(t, dt, env) : []) {
      const book = bookAt();
      if (event.key === "starfall") {
        star = { x: 60 + rng() * 380, y: 40 + rng() * 60 };
        if (book && inSight(windows.mid.y, windows.mid.h)) {
          air.comet({ x: book.x + 260, y: scroll - 20 }, book, 1.5, () => {
            bookFlare = 1;
            air.puff(book.x, book.y, 12);
          });
        }
      }
      if (event.key === "draught") turnLeaf();
    }
    const gust = director.progress("draught", t);
    const draught = gust < 0 ? 0 : Math.sin(Math.PI * gust) ** 1.5;
    hush = ease(hush, draught, 4, dt);
    const fall = director.progress("starfall", t);
    const flash = lightningFlash(director.progress("lightning", t));

    // The book turns a leaf by itself now and then, but only where it can be seen.
    if (dt > 0 && turning.at < 0 && t > turning.next && inSight(windows.mid.y, windows.mid.h)) turnLeaf();
    bookFlare = Math.max(0, bookFlare - dt / 1.8);
    play.step(t, dt, scroll);
    for (let slot = 0; slot < MEDALS.length; slot += 1) glow[slot] = ease(glow[slot], play.medal(slot, t), 3, dt);
    for (const [i, slot] of COMING.entries()) glow[slot] = ease(glow[slot], play.coming(i), 3, dt);
    glow[GREAT_BOOK] = 0.92 + 0.1 * Math.sin(t * 1.1) + 0.9 * bookFlare;

    ball.speed = ease(ball.speed, 0.05, 0.35, dt);
    ball.spin += ball.speed * dt;
    pointer.light = ease(pointer.light, pointer.on ? 1 : 0, 3, dt);
    air.step(dt, t, { top: scroll, bottom: scroll + innerHeight, aisle, draught });

    const onLedge = stepVolumes(dt, hall, set, play);
    const { count: lampCount, firstStrip } = chooseLamps(dt);
    const light = 1 + 0.9 * flash;
    const look: HallLook = {
      t,
      top,
      scroll,
      windowHeight: innerHeight,
      moon: [night.moon[0] * light, night.moon[1] * light, night.moon[2] * light],
      candle: CANDLE,
      airTop: night.airTop,
      airLow: night.airLow,
      lamps: lampList,
      lampCount,
      firstStrip,
      levels,
      glow,
      moving,
      onLedge,
      movingCount: writeFlyers(onLedge),
      leaves,
      leafCount: writeTurn(air.writeLeaves(leaves, pictures)),
      sparks,
      sparkCount: writeLantern(air.writeSparks(sparks)),
      stars: night.stars,
      cloud: night.cloud,
      rain: night.rain,
      snow: night.snow,
      flash,
      fall: fall < 0 ? [0, 0, 0, 0] : [star.x - 330 * fall, star.y + 196 * fall, fall, 210],
      draught,
      dust: 1,
      ball: {
        x: BALL.x,
        y: BALL.y + (1 - BALL_RATE) * scroll,
        r: BALL.r,
        turn: [...turnOf(0.1, 0, -0.32), ...turnOf(0.2, ball.spin, 0.41 - 0.32), ...turnOf(0.2, ball.spin, 0.09)],
        warm: 1 + 0.06 * Math.sin(t * 2.9),
      },
      words,
    };
    renderer.render(look);
    return true;
  };

  let volumeUv: [number, number, number, number][] = [];
  /** Sheet and place of the four pictures a loose leaf may carry. */
  let pictures: (readonly [number, number, number, number, number])[] = [];

  /* ---------------------------------------------------------------- what the reader does */

  /** Puts out or lights the candle at a place on the page; false when there is none. */
  const pinch = (x: number, y: number, from = WICK_REACH): boolean => {
    if (!hall) return false;
    let best = -1;
    let reach = from;
    for (const flame of hall.flames) {
      if (flame.rate !== 1 || flame.lamp >= lit.length) continue;
      const away = Math.hypot(flame.x - x, flame.y + 8 - y);
      if (away < reach) [best, reach] = [flame.lamp, away];
    }
    if (best < 0) return false;
    lit[best] = !lit[best];
    if (!lit[best]) air.puff(hall.lamps[best].x, hall.lamps[best].y - 8, 3);
    wake();
    return true;
  };

  const onPage = (clientX: number, clientY: number) => ({ x: clientX - sheet.width / 2, y: clientY + scroll });

  /** A tap on the open scene. */
  const touch = (x: number, y: number) => {
    wake();
    if (pinch(x, y)) return;
    if (Math.abs(x) > WALL_X && y > WALL_TOP) {
      air.puff(x, y);
      if (!air.startle(x, y)) air.release(x, y, 1, 0.4);
      return;
    }
    if (Math.hypot(x - BALL.x, y - BALL.y - (1 - BALL_RATE) * scroll) < BALL.r) {
      ball.speed = Math.min(2.6, ball.speed + 1.5);
      return;
    }
    if (inSight(page.getSnapshot().windows.ground.y) && y > page.getSnapshot().windows.ground.y) {
      if (!host.still) floorWave = t;
      wake(3);
      return;
    }
    let near = -1;
    let reach = MEDAL_REACH;
    MEDALS.forEach((_, slot) => {
      const at = medalAt(slot);
      const away = Math.hypot(at.x - x, at.y - y);
      if (away < reach) [near, reach] = [slot, away];
    });
    if (near >= 0 && play?.visit(near, x + sheet.width / 2, y - scroll)) return;
    air.puff(x, y, 5);
  };

  play = createHallPlay(page, bus, VOLUMES, {
    tapStage(at) {
      wake(3);
      if (at) {
        const spot = onPage(at.x, at.y);
        if (pinch(spot.x, spot.y, WICK_REACH_ON_BUTTON)) return false;
      }
      return true;
    },
    leaveVolume(volume, count) {
      const box = hall?.volumes[volume];
      if (box) air.release(box.x + box.w / 2, box.y - 6, count, 0.8);
    },
    wave(side) {
      wave = { at: t, side };
      wake(3);
    },
    openBook(at) {
      const spot = at && onPage(at.x, at.y);
      if (spot && pinch(spot.x, spot.y, WICK_REACH_ON_BUTTON)) return false;
      const book = bookAt();
      if (!book) return false;
      wake(4);
      air.release(book.x, book.y, burstCount(rng));
      air.puff(book.x, book.y, 10);
      if (!host.still) bookFlare = 1;
      turnLeaf();
      return true;
    },
    turnLeaf,
    comet(volume, to, land) {
      const box = hall?.volumes[volume];
      if (!box) return land();
      wake(3);
      air.comet({ x: box.x + box.w / 2, y: box.y }, { x: to.x - sheet.width / 2, y: to.y }, 1.3, land);
    },
    sendStar(slot, land) {
      const to = medalAt(slot);
      const leaf = air.leaves.at(-1);
      if (!leaf || !inSight(to.y)) return land();
      air.comet({ x: leaf.x, y: leaf.y }, to, 1.6, land);
    },
  });

  addEventListener(
    "pointermove",
    (event) => {
      pointer.x = event.clientX - sheet.width / 2;
      pointer.y = event.clientY + scroll;
      pointer.on = event.pointerType === "mouse";
      awakeUntil = Math.max(awakeUntil, t + 0.6);
    },
    host.listen,
  );
  html.addEventListener(
    "pointerleave",
    () => {
      pointer.on = false;
    },
    host.listen,
  );
  addEventListener(
    "scroll",
    () => {
      const before = scroll;
      scroll = window.scrollY;
      pointer.y += scroll - before;
      awakeUntil = Math.max(awakeUntil, t + AWAKE_S);
      if (!hall || !inSight(hall.table.y, 260)) return;
      turning.scrolled += Math.abs(scroll - before);
      if (turning.scrolled < SCROLL_TURN) return;
      turning.scrolled = 0;
      turnLeaf();
    },
    host.listen,
  );
  addEventListener(
    "click",
    (event) => {
      const hit = event.target as Element | null;
      if (host.modalOpen || hit?.closest("a, button, input, select, textarea, label, summary, dialog, [role], [tabindex]")) return;
      const { x, y } = onPage(event.clientX, event.clientY);
      touch(x, y);
    },
    host.listen,
  );
  host.onEnd(
    bus.on("hub:attention", ({ slug }: HubEventMap["hub:attention"]) => {
      wake(1.5);
      const card = page.getSnapshot().cards.find((entry) => entry.slug === slug);
      if (!card || card.kind === "upcoming" || aisle < 90) return;
      // A leaf slips out of the shelves beside the card the reader looks at.
      const side = card.rect.x + card.rect.w / 2 < sheet.width / 2 ? -1 : 1;
      if (air.leaves.length < 8) air.release(side * (WALL_X + aisle * 0.4), card.rect.y + card.rect.h * 0.5, 1, 0.3);
    }),
  );

  return host.open({
    key: "pages-stars",
    flag: "__pagesStarsBgInitialized",
    stepKey: STEP_KEY,
    frame,
    followsPage: true,
    layout() {
      pageDirty = true;
      wordsDirty = true;
    },
    async build(gpu, signal) {
      let images: ImageBitmap[];
      let made: HallSet;
      try {
        made = readHall(await loadManifest(`${BASE}hall.json`, signal));
        const names = ["", "-light"].flatMap((part) => Array.from({ length: made.sheets }, (_, i) => `${BASE}hall-${i}${part}.avif`));
        images = await loadImages(names, signal);
      } catch (error) {
        throw new StageError("plates", error);
      }
      const drawer = await createHallRenderer(gpu, made, images);
      set = made;
      volumeUv = ([0, 1, 2, 3] as const).map((i) => uvOf(made, `vol${i}`));
      pictures = ([0, 1, 2, 3] as const).map((i) => [made.plates[`sheet${i}`].s, ...uvOf(made, `sheet${i}`)] as const);
      renderer = drawer;
      return {
        resize: (width, height, quality) => drawer.resize(width, height, sheet.width, sheet.height, quality),
        draw,
        gpuMs: drawer.gpuMs,
        dispose: drawer.dispose,
      };
    },
    restMs: () => (t > awakeUntil && !air.busy && turning.at < 0 && ball.speed < 0.2 ? REST_MS : 0),
    rest() {
      air.clear();
      play?.rest();
    },
    dispose: () => play?.dispose(),
  });
}
