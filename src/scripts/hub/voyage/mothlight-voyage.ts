// The moon garden as a GPU scene (src/plan/hub/voyage-spec.md): a walk along a garden path that goes on as the page
// scrolls, with a lantern in the reader's hand. garden-play.ts ties it to the cards and the window buttons.
// MothlightBackground.astro mounts this; when it fails, the drawn garden takes its place.

import { createRng } from "../../_shared/scene-runtime";
import { flicker, keyLantern, LANTERN_CAP, pushSwing, spinSwing, stepSwing, tapLantern, type HungLantern, type LanternSpot, type Swing } from "../mothlight-core";
import { bus } from "../world/bus";
import { isoWeek, localDay, moonPhase } from "../world/calendar-core";
import { fnv1a } from "../world/geom";
import { getPageModel } from "../world/page-model";
import type { HubEventMap, HubSceneHandle } from "../world/types";
import { createDirector, nightAt, nightClock, pickWeather, worldParams, type DirectorEnv, type WorldEventDef } from "../world/world-core";
import { createAir, SPARK_STRIDE } from "./garden-air";
import {
  ACTOR,
  ACTORS,
  BLOOM_STRIDE,
  boughAt,
  BOUGH_Z,
  carryHand,
  clamp,
  DRIFT_RINGS,
  HAND_DROP,
  handLantern,
  HUNG_AT,
  layoutGarden,
  layStones,
  mix,
  moonDir,
  placeAt,
  readGarden,
  screenAt,
  smooth,
  soilAhead,
  viewAt,
  WALK,
  walkAt,
  type Garden,
  type PageShape,
  type PlateSet,
  type Rgb,
  type Stones,
  type Vec3,
  type View,
} from "./garden-core";
import { createFlock, type Errand, type Haunt } from "./garden-moths";
import { GARDEN_WEATHER, gardenNight, meteorAt } from "./garden-night-core";
import { createGardenPlay, type GardenPlay } from "./garden-play";
import { createGardenRenderer, MAX_SPARKS, type GardenRenderer, type Light, type Look } from "./garden-renderer";
import { breathe } from "./gl-core";
import { createStageHost, StageError } from "./host";
import { linearOf } from "./night-core";
import { loadImages, loadManifest } from "./plates";

const BASE = `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}assets/hub/voyage/mothlight/`;
/** The step this browser settled on, so the next page of the session starts there. */
const STEP_KEY = "piichan-novels:garden-step";
/** The garden stands the same way every week: its places are composed around the page. */
const GARDEN_SEED = 7;
const SHEETS = 3;
/** Nobody acts: moths, mist and flames need no more than this between two frames. */
const REST_MS = 1000 / 30;
const AWAKE_S = 2;
/** The page's side is looked at this often. */
const PLAY_STEP_S = 1 / 30;
/** Words that stand on the scene itself, without a panel of their own. */
const WORDS = [".hub-kicker", "#hub-title", ".hub-title-group > p", "#hub-library-title", ".hub-footer-next", ".hub-footer-row span", ".hub-footer-picker"];
const WORDS_ROOM = 4;
/** How fast the walk follows the page, and one step of it. */
const WALK_RATE = 6.5;
const STEP_M = 0.72;
/** The lantern is held this far ahead, nearer where the ground is. */
const HAND_NEAR_M = 1.7;
const HAND_FAR_M = 3.1;
const HAND_POWER = 0.85;
/** Light of the hand lantern opens flowers up to here. */
const OPENS_M = 1.05;
const MOTHS = { full: 10, light: 6 } as const;
const LIGHTS = 8;
/** A touch this close to a flower or a cocoon means it, in window heights. */
const TOUCH = 0.11;
/** A moth passes this close behind the flame, from here to there across it, in this time: then its shadow is large and slow. */
const PASS = { behind: 0.128, from: 0.33, to: -0.18, lower: 0.022, seconds: 9 } as const;
/** Length of the bough, and how close to a hung lantern a tap takes it down, in metres. */
const BOUGH_M = 10;
const HUNG_REACH_M = 0.3;
const POLLEN: Rgb = [1, 0.86, 0.5];
const FLOWERS = 4;

type GardenEvent = "wings" | "gust" | "moonmoth" | "waking" | "meteor";
const EVENTS: readonly WorldEventDef<GardenEvent>[] = [
  { key: "wings", everyS: 50, durationS: 8, window: "stage", firstAfterS: 6 },
  { key: "gust", everyS: 70, durationS: 7, firstAfterS: 15 },
  { key: "moonmoth", everyS: 95, durationS: 9, firstAfterS: 12 },
  { key: "waking", everyS: 240, durationS: 13, window: "mid", big: true, firstAfterS: 20 },
  { key: "meteor", everyS: 170, durationS: 1.2, weather: ["clear"], firstAfterS: 30 },
];

/** The box of the letters themselves in the document; their elements are often as wide as the page. */
function textBox(selector: string): { x: number; y: number; w: number; h: number } | undefined {
  const range = document.createRange();
  const boxes = [...document.querySelectorAll(selector)]
    .flatMap((element) => [...element.childNodes])
    .filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
    .flatMap((node) => {
      range.selectNode(node);
      return [...range.getClientRects()];
    });
  if (boxes.length === 0) return undefined;
  const x = Math.min(...boxes.map((box) => box.left)) - WORDS_ROOM;
  const y = Math.min(...boxes.map((box) => box.top)) - WORDS_ROOM;
  return { x, y: y + window.scrollY, w: Math.max(...boxes.map((box) => box.right)) + WORDS_ROOM - x, h: Math.max(...boxes.map((box) => box.bottom)) + WORDS_ROOM - y };
}

/** Moves towards a goal; with no time passing (a still picture) it is there at once. */
const ease = (value: number, to: number, rate: number, dt: number) => (dt > 0 ? value + (to - value) * (1 - Math.exp(-rate * dt)) : to);

export function mount(root: HTMLElement): HubSceneHandle {
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const asked = worldParams(params);
  const now = new Date();
  const seedText = params.get("seed");
  const seedAsked = seedText !== null && seedText.trim() !== "" && Number.isFinite(Number(seedText)) ? Math.trunc(Number(seedText)) >>> 0 : null;
  const seed = seedAsked ?? fnv1a(`mothlight:${isoWeek(now)}`);
  const weather = pickWeather(GARDEN_WEATHER, "mothlight", localDay(now), asked.weather);
  const readClock = () => (asked.hour !== null ? nightAt(asked.hour) : nightClock(new Date()));
  const phase = moonPhase(now);

  const host = createStageHost(root);
  root.append(host.canvas);
  const page = getPageModel();
  const rng = createRng(seed ^ 0x6d07);
  const director = createDirector(EVENTS, { seed, force: asked.event });
  const flock = createFlock(MOTHS.full, rng);
  const air = createAir(rng);

  let set: PlateSet | null = null;
  let renderer: GardenRenderer | null = null;
  let stones: Stones | null = null;
  let garden: Garden | null = null;
  /** Why the later plates could not be had. */
  let broken: unknown = null;
  let hand: Float32Array | null = null;
  let play: GardenPlay | null = null;

  /* ---------------------------------------------------------------- the page */

  let shape: PageShape | null = null;
  let laidFor = "";
  let pageDirty = true;
  let scroll = window.scrollY;
  let wordBoxes: ({ x: number; y: number; w: number; h: number } | undefined)[] = [];
  const words = new Float32Array(4 * WORDS.length);

  /** Tells flowers apart from one layout to the next, which may have more or fewer of them. */
  const namesOf = (blooms: Garden["blooms"]) => {
    let others = 0;
    return blooms.map(({ story, rank }) => (story >= 0 ? `story ${story}/${rank}` : `${others++}`));
  };

  const measure = () => {
    pageDirty = false;
    const { shell, windows, parts } = page.getSnapshot();
    const right = parts.sideNote && parts.sideNote.w > 0 ? parts.sideNote.x : shell.x + shell.w;
    shape = {
      w: innerWidth,
      h: innerHeight,
      range: Math.max(1, html.scrollHeight - innerHeight),
      column: shell,
      stage: windows.stage,
      mid: windows.mid,
      ground: windows.ground,
      gap: { left: shell.x + shell.w * 0.48, right, top: 100, bottom: Math.max(260, windows.stage.y - 145) },
    };
    wordBoxes = WORDS.map(textBox);
    // The length of the page only stretches the walk; everything else moves plants to new places.
    const key = JSON.stringify([shape.w, shape.h, shape.column, shape.stage, shape.mid.h, shape.ground.h, shape.gap]);
    if (!set || !renderer || !stones || key === laidFor) return;
    laidFor = key;
    const before = new Map(namesOf(garden?.blooms ?? []).map((name, i) => [name, opens[i]]));
    garden = layoutGarden(set, shape, seedAsked ?? GARDEN_SEED, FLOWERS);
    const { blooms, bloomData } = garden;
    opens = namesOf(blooms).map((name) => before.get(name) ?? { open: 0, light: 0, to: 0 });
    opens.forEach(({ open, light }, i) => bloomData.set([open, light], i * BLOOM_STRIDE + 8));
    renderer.setGarden(garden, stones);
    bloomsMoved = true;
  };

  /** Where those words are on the screen now. */
  const placeWords = (h: number, w: number) => {
    words.fill(0);
    wordBoxes.forEach((box, i) => {
      if (!box || box.y + box.h < scroll || box.y > scroll + h) return;
      words.set([(box.x + box.w / 2) / w, 1 - (box.y - scroll + box.h / 2) / h, box.w / 2 / w, box.h / 2 / h], i * 4);
    });
  };

  /* ---------------------------------------------------------------- state */

  let t = 0;
  let awakeUntil = 0;
  let playClock = 0;
  let clock = readClock();
  let clockAt = 0;
  let begun = false;
  /** False while the scene stands still: then what the reader does shows at once instead of moving. */
  let moving = true;
  let z = WALK.gate as number;
  let stride = 0;
  let pace = 0;
  let view: View | null = null;
  const pointer = { x: 0, y: 0, on: false, speed: 0 };
  const held = { x: 0, y: 0, d: HAND_FAR_M, level: 0, swing: 0, swingSpeed: 0 };
  const swings: Record<"stage" | "pier" | "walk" | "far" | "mid", Swing> = {
    stage: { angle: 0, vel: 0, spin: 0.4, spinVel: 0 },
    pier: { angle: 0, vel: 0, spin: 0.2, spinVel: 0 },
    walk: { angle: 0, vel: 0, spin: 0.7, spinVel: 0 },
    far: { angle: 0, vel: 0, spin: 0.1, spinVel: 0 },
    mid: { angle: 0, vel: 0, spin: 0.3, spinVel: 0 },
  };
  const actors = new Float32Array(ACTORS * 4);
  /** Lanterns the reader has hung on the bough: x in metres, and by row of the actors how brightly each burns. */
  let hung: HungLantern[] = [];
  let hungId = 0;
  const rows = Array.from({ length: LANTERN_CAP }, () => ({ id: 0, x: 0, level: 0 }));
  let opens: { open: number; light: number; to: number }[] = [];
  let bloomsMoved = false;
  /** Scene time at which the reader first stood in the meadow; its flowers open from there on and stay. */
  let meadowAt = Infinity;
  const rings = new Float32Array(DRIFT_RINGS);
  const cocoons = [1, 1];
  const accent = { rgb: [0, 0, 0] as Rgb, share: 0, to: 0 };
  const sparks = new Float32Array(MAX_SPARKS * SPARK_STRIDE);
  let meteor: [number, number] = [0.3, 0.2];
  let scrollSpeed = 0;
  /** When a moth last set out to pass the lantern of the stage. */
  let passAt = -Infinity;
  let lamp: { x: number; y: number; power: number } | null = null;

  const wake = (seconds = AWAKE_S) => {
    awakeUntil = Math.max(awakeUntil, t + seconds);
    host.redraw();
  };
  const inSight = (y: number, h: number) => y + h > scroll && y < scroll + innerHeight;
  /** A place on the screen in window heights, as the garden counts. */
  const inHeights = ({ x, y }: { x: number; y: number }) => ({ x: x / innerHeight, y: y / innerHeight });
  const inPixels = ({ x, y }: { x: number; y: number }) => ({ x: x * innerHeight, y: y * innerHeight });

  /* ---------------------------------------------------------------- the reader's lantern */

  const holdLantern = (dt: number, seen: View): Vec3 | null => {
    const wanted = pointer.on && !host.modalOpen ? 1 : 0;
    held.level = Math.abs(wanted - held.level) < 0.005 ? wanted : ease(held.level, wanted, 7, dt);
    pointer.speed *= Math.exp(-9 * dt);
    if (held.level === 0) return null;
    const soil = soilAhead(seen, pointer.y);
    held.d = ease(held.d, soil === null ? HAND_FAR_M : clamp(soil * 0.74, HAND_NEAR_M, HAND_FAR_M), 6, dt);
    const before = held.x;
    held.x = held.level < 0.05 ? pointer.x : ease(held.x, pointer.x, 22, dt);
    held.y = held.level < 0.05 ? pointer.y : ease(held.y, pointer.y, 22, dt);
    if (dt > 0) {
      // It hangs from the hand and lags behind it.
      const pull = clamp((held.x - before) / dt, -2.5, 2.5);
      held.swingSpeed += (-38 * held.swing - 4.2 * held.swingSpeed - 16 * pull * 0.35) * dt;
      held.swing = clamp(held.swing + held.swingSpeed * dt, -0.6, 0.6);
    } else held.swing = 0;
    return placeAt(seen, held.x, held.y, held.d);
  };

  /* ---------------------------------------------------------------- lamps */

  const swingOf = (actor: number): Swing =>
    actor === ACTOR.stage ? swings.stage : actor === ACTOR.pier ? swings.pier : actor === ACTOR.walk ? swings.walk : actor === ACTOR.far ? swings.far : swings.mid;

  /** 0..1 while a moth is on its way past the lantern of the stage. */
  const passing = () => {
    const u = (t - passAt) / PASS.seconds;
    return smooth(0.08, 0.3, u) * (1 - smooth(0.84, 1, u));
  };

  /** Every light of this frame, the reader's own first, then by how much each matters here. */
  const light = (g: Garden, seen: View, grip: Vec3 | null, power: number): Light[] => {
    const lights: Light[] = [];
    if (grip) {
      const at: Vec3 = [grip[0] - Math.sin(-held.swing) * HAND_DROP, grip[1] - HAND_DROP * Math.cos(held.swing), grip[2] + 0.08];
      const k = HAND_POWER * held.level * (1 + 0.6 * (flicker(t, 0.7) - 1));
      lights.push({ at, size: 0.05, rgb: [k, k * 0.5, k * 0.17], cage: 0.4 + held.swing });
    }
    // The flame a moth passes must be one of those worked out per pixel, or its shadow has no edge.
    const blaze = passing();
    const rest = g.lamps.flatMap((one) => {
      const row = one.actor * 4;
      const strength = actors[row + 3];
      const d = seen.eye[2] - one.at[2];
      if (strength <= 0.01 || d < -1.5 || d > 26) return [];
      const turn = actors[row + 2];
      const at: Vec3 = [one.at[0] + actors[row] + Math.sin(turn) * one.drop, one.at[1] + actors[row + 1] + (1 - Math.cos(turn)) * one.drop, one.at[2]];
      const k = one.power * strength * power;
      return [{ matters: (k * (one.actor === ACTOR.stage ? 1 + 40 * blaze : 1)) / (1 + Math.max(0, d - 3) ** 2), light: { at, size: one.size, rgb: [one.tone[0] * k, one.tone[1] * k, one.tone[2] * k], cage: one.cage ? swingOf(one.actor).spin : null } as Light }];
    });
    rest.sort((a, b) => b.matters - a.matters);
    for (const { light: one } of rest.slice(0, LIGHTS - lights.length)) lights.push(one);
    return lights;
  };

  const moveActors = (dt: number, g: Garden, breeze: number) => {
    for (const [i, name] of (["stage", "pier", "walk", "far", "mid"] as const).entries()) {
      const swing = swings[name];
      stepSwing(swing, dt, breeze * (0.12 + 0.05 * i) * Math.sin(t * (0.9 + 0.13 * i) + i * 2.1));
    }
    const put = (actor: number, x: number, y: number, turn: number, strength: number) => actors.set([x, y, turn, strength], actor * 4);
    // Wings at the glass make the flame flare.
    const blaze = passing();
    put(ACTOR.stage, 0, 0, swings.stage.angle * (1 - blaze), flicker(t, 0) * (1 + 1.3 * blaze));
    put(ACTOR.haze, 0, 0, 0, blaze);
    put(ACTOR.pier, 0, 0, swings.pier.angle * 0.5, flicker(t, 1.3));
    put(ACTOR.walk, 0, 0, swings.walk.angle * 0.5, flicker(t, 2.9));
    put(ACTOR.far, 0, 0, swings.far.angle * 0.5, flicker(t, 4.4));
    // Its picture ends where the window does when the reader stands before it; from afar it is lost in the haze.
    put(ACTOR.bough, 0, 0, 0, 1 - smooth(5.2, 8, z - BOUGH_Z));
    // The sleepers turn a little while the light in one of them wakes.
    const waking = director.progress("waking", t);
    const stir = waking < 0 ? 0 : Math.sin(Math.PI * waking);
    cocoons.forEach((_, i) => {
      const beat = i === 0 ? stir * (0.55 + 0.45 * Math.sin(t * 5.2) ** 2) : 0;
      const near = actors[ACTOR.bough * 4 + 3];
      cocoons[i] = ease(cocoons[i], (play?.cocoon(i, t) ?? 1) + 1.7 * beat, 4, dt);
      const breath = 1 + 0.12 * Math.sin(t * 0.9 + i * 2);
      put(ACTOR.cocoonA + i, 0, 0, swings.mid.angle * 0.35 + 0.035 * Math.sin(t * 0.8 + i * 1.7) + 0.05 * beat * Math.sin(t * 9), cocoons[i] * breath * near);
    });
    rows.forEach((row, i) => {
      const on = hung.some(({ id }) => id === row.id);
      row.level = Math.abs(row.level - (on ? 1 : 0)) < 0.01 ? (on ? 1 : 0) : ease(row.level, on ? 1 : 0, on ? 5 : 7, dt);
      put(ACTOR.hung + i, row.x - HUNG_AT[0], boughAt(g.bough, row.x) - 0.12 - HUNG_AT[1], swings.mid.angle * (0.8 + 0.15 * i), row.level * flicker(t, i * 1.9));
    });
    put(ACTOR.hand, 0, 0, held.swing, held.level * flicker(t, 0.7));
    // The meadow opens from the reader's feet outwards and stays open.
    rings.forEach((ring, i) => {
      const goal = t >= meadowAt + (dt > 0 ? i * 0.42 : 0) ? 1 : 0;
      rings[i] = Math.abs(goal - ring) < 0.004 ? goal : ease(ring, goal, 1.5, dt);
      put(ACTOR.drift + i, 0, 0, 0, rings[i]);
    });
  };

  /* ---------------------------------------------------------------- flowers */

  const openBlooms = (dt: number, g: Garden, seen: View, flame: Vec3 | null) => {
    if (!renderer) return;
    const far = seen.eye[2] - 16;
    const wave = (t - meadowAt) * 2.6;
    g.blooms.forEach((bloom, i) => {
      const [x, y, bz] = bloom.at;
      if (bz > seen.eye[2] || bz < far) return;
      const state = opens[i];
      const story = bloom.story >= 0 ? play?.flower(bloom.story, t) : undefined;
      let near = 0;
      if (flame) near = 1 - smooth(OPENS_M * 0.45, OPENS_M, Math.hypot(x - flame[0], y - flame[1], 0.5 * (bz - flame[2])));
      // Light opens a flower, and it stays open; the flower of a story also tells whether it is read to the end.
      if (near > 0.25 || (story && story.light > 0.1)) state.to = 1;
      else if (story) state.to = Math.max(state.to, story.open);
      if (bz < -56 && seen.eye[2] - bz < wave) state.to = 1;
      const open = ease(state.open, state.to, 1.1 + 0.5 * (i % 3), dt);
      const glow = ease(state.light, state.to * Math.max(0.34, near, story?.light ?? 0), 2.2, dt);
      if (Math.abs(open - state.open) < 5e-4 && Math.abs(glow - state.light) < 2e-3) return;
      if (state.open < 0.4 && open >= 0.4 && dt > 0) air.puff([x, y + 0.08, bz + 0.05], 5, POLLEN);
      state.open = open;
      state.light = glow;
      g.bloomData[i * BLOOM_STRIDE + 8] = open;
      g.bloomData[i * BLOOM_STRIDE + 9] = glow;
      bloomsMoved = true;
    });
    if (!bloomsMoved) return;
    bloomsMoved = false;
    renderer.updateBlooms(g.bloomData);
  };

  /** The moth whose wings stand large in a lantern's light: close behind the flame, so that the shadow falls far. */
  const castOf = (poses: Look["moths"], lights: readonly Light[]): Look["cast"] => {
    let best: Look["cast"] = null;
    let nearest = 0.62;
    const blaze = passing();
    const flame = garden?.lamps.find(({ actor }) => actor === ACTOR.stage)?.at;
    if (blaze > 0 && flame) {
      const lamp = lights.findIndex(({ at }) => Math.hypot(at[0] - flame[0], at[2] - flame[2]) < 0.4);
      const moth = flock.moths.findIndex(({ mode, at }) => mode === "errand" && Math.abs(flame[2] - PASS.behind - at[2]) < 0.05);
      if (lamp >= 0 && moth >= 0 && moth < poses.length) return { moth, light: lamp, depth: blaze };
    }
    lights.slice(0, 2).forEach((one, i) => {
      if (one.cage === null) return;
      poses.forEach((pose, k) => {
        const d = Math.hypot(pose.at[0] - one.at[0], pose.at[1] - one.at[1]);
        const behind = one.at[2] - pose.at[2];
        if (pose.alpha > 0.5 && behind > 0.04 && behind < 0.5 && d < nearest) [best, nearest] = [{ moth: k, light: i, depth: 0.3 * (1 - smooth(0.12, 0.62, d)) }, d];
      });
    });
    return best;
  };

  /* ---------------------------------------------------------------- one frame */

  const acrossTheMoon = (seconds: number): Errand => {
    const side = rng() > 0.5 ? 1 : -1;
    return {
      seconds,
      beat: 2.1,
      path: (u, { moon, ...rest }) => placeAt({ moon, ...rest }, moon.x + side * (u - 0.5) * moon.r * 7, moon.y + moon.r * (0.35 - 0.7 * u + 0.16 * Math.sin(u * 14)), 5.6),
    };
  };

  /** One comes to the lantern of the stage and passes close behind its flame: its wings cross the hedges and the trees. */
  const passStage = () => {
    const flame = garden?.lamps.find(({ actor }) => actor === ACTOR.stage)?.at;
    if (!flame || !moving) return;
    flock.scatter(flame, 0.7);
    const path: Errand["path"] = (u) => {
      const far = 0.7 * (1 - smooth(0, 0.28, u)) - 0.7 * smooth(0.86, 1, u);
      return [flame[0] + far + mix(PASS.from, PASS.to, smooth(0.2, 0.95, u)), flame[1] - PASS.lower + 0.012 * Math.sin(u * 9), flame[2] - PASS.behind];
    };
    if (flock.send(1, () => ({ seconds: PASS.seconds, beat: 0.4, spread: true, path })) > 0) passAt = t;
    wake(PASS.seconds);
  };

  const happen = (dt: number) => {
    if (dt === 0 || !shape) return;
    const { stage, mid, ground } = shape;
    const boxes = { stage, mid, ground };
    const env: DirectorEnv = { visible: (name) => inSight(boxes[name].y, boxes[name].h), phase: clock.phase, weather, tier: host.quality().tier === "full" ? 0 : 1 };
    for (const event of director.step(t, dt, env)) {
      if (event.key === "wings") passStage();
      if (event.key === "moonmoth") flock.send(1, () => acrossTheMoon(8.5));
      if (event.key === "meteor") meteor = [0.12 + 0.7 * rng(), 0.06 + 0.16 * rng()];
      if (event.key === "gust") swings.stage.vel += rng() > 0.5 ? 0.7 : -0.7;
    }
  };

  const draw = (dt: number): boolean => {
    if (broken) throw broken;
    if (!renderer || !set) return false;
    if (pageDirty) measure();
    if (!garden || !shape) return false;
    t += dt;
    moving = dt > 0;
    if (t - clockAt > 20) {
      clock = readClock();
      clockAt = t;
    }
    const night = gardenNight(clock, weather, phase);
    happen(dt);

    // The reader walks: the place follows the page with some weight, and the eye rises and sinks with each step.
    const to = walkAt(scroll, shape);
    const last = z;
    z = begun && dt > 0 ? ease(z, to, WALK_RATE, dt) : to;
    begun = true;
    const speed = dt > 0 ? Math.min(6, Math.abs(z - last) / dt) : 0;
    pace = ease(pace, Math.min(1, speed / 2.2), 5, dt);
    stride += (Math.min(1.9, speed) * dt * Math.PI) / STEP_M;
    view = viewAt(z, shape);
    view.eye[1] += 0.022 * pace * Math.abs(Math.sin(stride)) - 0.011 * pace;
    view.eye[0] += 0.016 * pace * Math.sin(stride);
    scrollSpeed *= Math.exp(-7 * dt);

    const gust = director.progress("gust", t);
    const breeze = night.wind + (gust < 0 ? 0 : 1.7 * Math.sin(Math.PI * gust));
    const grip = holdLantern(dt, view);
    moveActors(dt, garden, breeze);
    const lights = light(garden, view, grip, night.lamps);
    const flame = grip ? lights[0].at : null;

    if (meadowAt === Infinity && z < WALK.meadow + 2.5) meadowAt = dt > 0 ? t : -Infinity;
    openBlooms(dt, garden, view, flame);

    const haunts: Haunt[] = lights.flatMap(({ at, cage }, i) => (cage === null || (grip && i === 0) ? [] : [{ at, reach: 0.8 }]));
    flock.step({ t, view, hand: flame, speed: pointer.speed, lamps: haunts, flowers: resting(garden, view) }, dt);
    // Right before the eye a wing would fill the picture.
    const eyeZ = view.eye[2];
    const poses = flock.poses().slice(0, host.quality().tier === "full" ? MOTHS.full : MOTHS.light);
    for (const pose of poses) pose.alpha *= smooth(1, 1.7, eyeZ - pose.at[2]);

    playClock += dt;
    if (dt > 0 && playClock >= PLAY_STEP_S) {
      playClock = 0;
      lamp = null;
      const first = lights.find((_, i) => !(grip && i === 0));
      const at = first && screenAt(view, first.at);
      if (first && at) lamp = { x: clamp((at.x * shape.h) / shape.w, 0, 1), y: clamp(at.y, 0, 1), power: clamp(first.rgb[0] / (0.4 + at.d * 0.3), 0, 1) };
      play?.step(t, scrollSpeed, lamp);
    }

    accent.share = ease(accent.share, accent.to, 2, dt);
    air.step(dt);
    placeWords(shape.h, shape.w);
    const fall = director.progress("meteor", t);
    if (hand && grip) carryHand(hand, grip);
    renderer.render({
      t,
      view,
      moonDir: moonDir(view),
      moon: night.moon,
      phase: night.phase,
      disc: night.disc,
      sky: night.sky,
      rim: night.rim,
      cloud: night.cloud,
      wet: night.wet,
      rain: night.rain,
      stars: night.stars,
      milky: 0.45 * night.stars * smooth(-52, WALK.meadow, z),
      wind: breeze,
      air: night.air,
      accent: accent.rgb,
      accentShare: accent.share,
      lights,
      actors,
      moths: poses,
      cast: castOf(poses, lights),
      hand: grip ? hand : null,
      sparks,
      sparkCount: air.write(sparks, view, t, night.moon),
      meteor: meteorAt(fall, meteor[0] * view.lens[3], meteor[1]),
      words,
      exposure: night.exposure,
      floor: smooth(-50, WALK.meadow, z),
    });
    return true;
  };

  /** Open flowers a moth may sit on. */
  const resting = (g: Garden, seen: View): Vec3[] => {
    const list: Vec3[] = [];
    g.blooms.forEach((bloom, i) => {
      const d = seen.eye[2] - bloom.at[2];
      if (d > 1.6 && d < 8 && opens[i].open > 0.7 && list.length < 12) list.push(bloom.at);
    });
    return list;
  };

  /* ---------------------------------------------------------------- what the reader does */

  /** Index of the nearest of some places to a point of the screen (CSS px), or -1. */
  const nearest = (at: { x: number; y: number }, places: readonly (Vec3 | undefined)[]): number => {
    if (!view) return -1;
    const point = inHeights(at);
    let best = -1;
    let reach = TOUCH;
    for (const [i, place] of places.entries()) {
      const spot = place && screenAt(view, place);
      const away = spot ? Math.hypot(spot.x - point.x, spot.y - point.y) : Infinity;
      if (away < reach) [best, reach] = [i, away];
    }
    return best;
  };
  /** The middle of each story's plant. */
  const beds = (): (Vec3 | undefined)[] => Array.from({ length: FLOWERS }, (_, story) => garden?.blooms.find((bloom) => bloom.story === story && bloom.rank === 0)?.at);

  /** Which story's flower was touched, FLOWERS for the lantern among them, or -1; whichever is nearest was meant. */
  const atStage = (at: { x: number; y: number }) => nearest(at, [...beds(), garden?.lamps.find(({ actor }) => actor === ACTOR.stage)?.at]);

  /** The lantern turns and swings, and a moth comes to it. */
  const turnLantern = (at: { x: number; y: number } | null) => {
    wake(4);
    const side = at && at.x > innerWidth / 2 ? -1 : 1;
    spinSwing(swings.stage, side);
    pushSwing(swings.stage, 0.7 * side);
    if (!moving) swings.stage.spin += 0.5;
    passStage();
  };

  /** The open garden was touched: flowers near that place open, and pollen goes up. */
  const touch = (x: number, y: number) => {
    if (!view || !garden) return;
    wake();
    const point = inHeights({ x, y });
    if (Math.hypot(point.x - view.moon.x, point.y - view.moon.y) < view.moon.r * 1.15) {
      flock.send(1, () => acrossTheMoon(6));
      return;
    }
    if (atStage({ x, y }) === FLOWERS) return turnLantern({ x, y });
    const ahead = clamp(soilAhead(view, point.y) ?? 4.5, 1.6, 12);
    const at = placeAt(view, point.x, point.y, ahead);
    air.puff([at[0], at[1] + 0.05, at[2]], 14, POLLEN);
    garden.blooms.forEach((bloom, i) => {
      if (Math.hypot(bloom.at[0] - at[0], bloom.at[2] - at[2]) < 1.5) opens[i].to = 1;
    });
    flock.scatter(at, 0.8);
  };

  /** Hangs a lantern where the bough was touched, or takes down the one that hangs there. */
  const hang = (at: { x: number; y: number } | null) => {
    if (!view || !garden) return;
    const d = view.eye[2] - HUNG_AT[2];
    const [f, middle] = view.lens;
    const across = (x: number) => (view as View).eye[0] + ((x - middle) * d) / f;
    hungId += 1;
    const wide = view.lens[3];
    // The rules of the drawn garden count in shares; here they are shares of the bough's length.
    const on = (x: number): LanternSpot => ({ plane: "mid", u: across(x) / BOUGH_M, v: 0 });
    const next = at
      ? tapLantern(hung, on(at.x / innerHeight), hungId, () => ({ w: BOUGH_M, h: 1 }), HUNG_REACH_M)
      : keyLantern(hung, [0.33, 0.62, 0.86].map((share) => on(share * wide)), hungId);
    for (const one of next) {
      if (hung.some(({ id }) => id === one.id)) continue;
      // The darkest row of the actors carries the new one.
      const row = rows.filter(({ id }) => !next.some((other) => other.id === id)).sort((a, b) => a.level - b.level)[0];
      if (row) Object.assign(row, { id: one.id, x: one.u * BOUGH_M, level: 0 });
    }
    hung = next;
    pushSwing(swings.mid, rng() > 0.5 ? 0.5 : -0.5);
  };

  play = createGardenPlay(
    page,
    bus,
    {
      send(count, to, land) {
        wake(3);
        const sent = flock.send(count, (i) => ({
          seconds: 1.5 + 0.35 * i,
          path(u, seen) {
            const at = to(i);
            if (!at) return null;
            const point = inHeights(at);
            return placeAt(seen, point.x + 0.05 * Math.sin(u * 9 + i) * (1 - u), point.y - 0.09 * Math.sin(Math.PI * u), 5.2);
          },
          done: () => land(i),
        }));
        if (sent === 0) wake();
      },
      release(from) {
        if (view) flock.release(placeAt(view, from.x / innerHeight, from.y / innerHeight, 5.2));
        wake();
      },
      tapStage(at) {
        const hit = at ? atStage(at) : -1;
        if (hit >= 0 && hit < FLOWERS) {
          wake();
          return hit;
        }
        turnLantern(at);
        return -1;
      },
      tapMid(at) {
        wake(4);
        const cocoon = at ? nearest(at, garden?.cocoons ?? []) : -1;
        if (cocoon < 0) hang(at);
        else pushSwing(swings.mid, cocoon === 0 ? -0.5 : 0.5);
        return cocoon;
      },
      push(where, side) {
        wake(4);
        pushSwing(swings[where], side);
        if (!moving) swings[where].angle = side * 0.25;
      },
      spot(kind, index) {
        const at = kind === "flower" ? beds()[index] : garden?.cocoons[index];
        const spot = at && view ? screenAt(view, at) : null;
        return spot && inPixels(spot);
      },
      startle() {
        wake();
        if (view) flock.scatter(placeAt(view, view.lens[3] / 2, 0.5, 4), 2.2);
      },
    },
    rng,
  );

  const onAttention = ({ slug }: HubEventMap["hub:attention"]) => {
    wake();
    const card = page.getSnapshot().cards.find((entry) => entry.slug === slug);
    const rgb = card ? linearOf(card.accent) : null;
    accent.to = rgb ? 1 : 0;
    if (rgb) accent.rgb = rgb;
  };
  host.onEnd(bus.on("hub:attention", onAttention));
  const attention = bus.last("hub:attention");
  if (attention) onAttention(attention);

  let movedAt = 0;
  addEventListener(
    "pointermove",
    (event) => {
      const { x, y } = inHeights({ x: event.clientX, y: event.clientY });
      const passed = Math.max(0.004, (event.timeStamp - movedAt) / 1000);
      movedAt = event.timeStamp;
      if (pointer.on && passed < 0.25) pointer.speed = mix(pointer.speed, Math.hypot(x - pointer.x, y - pointer.y) / passed, 0.35);
      pointer.x = x;
      pointer.y = y;
      pointer.on = event.pointerType === "mouse";
      wake(1);
    },
    host.listen,
  );
  html.addEventListener(
    "pointerleave",
    () => {
      pointer.on = false;
      host.redraw();
    },
    host.listen,
  );
  let scrolledAt = 0;
  addEventListener(
    "scroll",
    (event) => {
      const next = window.scrollY;
      const passed = Math.max(0.008, (event.timeStamp - scrolledAt) / 1000);
      scrolledAt = event.timeStamp;
      if (passed < 0.25) scrollSpeed = Math.max(scrollSpeed, Math.abs(next - scroll) / passed);
      scroll = next;
      wake();
    },
    host.listen,
  );
  addEventListener(
    "click",
    (event) => {
      const hit = event.target as Element | null;
      if (host.modalOpen || hit?.closest("a, button, input, select, textarea, label, summary, dialog, [role], [tabindex]")) return;
      touch(event.clientX, event.clientY);
    },
    host.listen,
  );

  return host.open({
    key: "mothlight",
    flag: "__mothlightBgInitialized",
    stepKey: STEP_KEY,
    followsPage: true,
    layout() {
      pageDirty = true;
    },
    async build(gpu, signal) {
      const sheet = (i: number) => [`${BASE}garden-${i}.avif`, `${BASE}garden-${i}-hue.avif`];
      let plates: PlateSet;
      let images: ImageBitmap[];
      try {
        [plates, images] = await Promise.all([
          loadManifest(`${BASE}garden.json`, signal).then(readGarden),
          loadImages([`${BASE}wings.avif`, `${BASE}moon.avif`, ...sheet(0)], signal),
        ]);
      } catch (error) {
        throw new StageError("plates", error);
      }
      const made = await createGardenRenderer(gpu, SHEETS, images[0], images[1]);
      await made.addSheet(0, images[2], images[3]);
      stones ??= await layStones(3, -112, breathe);
      set = plates;
      hand = handLantern(plates);
      renderer = made;
      laidFor = "";
      pageDirty = true;
      // What stands further along the path comes after the first picture.
      void (async () => {
        try {
          for (let i = 1; i < SHEETS; i += 1) {
            const [light, hue] = await loadImages(sheet(i), signal);
            await made.addSheet(i, light, hue);
            host.redraw();
          }
        } catch (error) {
          // Without its bough and its meadow this is not the walk: the next frame gives way to the drawn garden.
          if (!signal.aborted) broken = error;
          host.redraw();
        }
      })();
      return {
        resize: (width, height, { scale, tier }) => made.resize(width, height, scale, tier === "full"),
        draw,
        gpuMs: made.gpuMs,
        dispose: made.dispose,
      };
    },
    restMs: () => (t > awakeUntil && Math.abs(z - (shape ? walkAt(scroll, shape) : z)) < 0.002 ? REST_MS : 0),
    rest() {
      air.clear();
      play?.rest();
    },
    dispose: () => play?.dispose(),
  });
}
