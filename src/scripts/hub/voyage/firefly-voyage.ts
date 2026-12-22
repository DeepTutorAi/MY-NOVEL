// The canal at night as a GPU scene (src/plan/hub/voyage-spec.md, section 3): mounts into the
// theme's sky and drifts along the canal as the page scrolls; canal-play.ts ties it to the cards and
// the window buttons. The still picture is the CSS background of the sky root, so failing means
// taking the canvas away.
// FireflyBackground.astro mounts this only while motion is allowed.

import { fnv1a } from "../world/geom";
import { bus } from "../world/bus";
import { isoWeek, localDay } from "../world/calendar-core";
import { createDirector, nightAt, nightClock, pickWeather, worldParams, type DirectorEnv, type WorldEventDef } from "../world/world-core";
import type { HubEventMap, HubSceneHandle } from "../world/types";
import { createRng } from "../../_shared/scene-runtime";
import { getPageModel } from "../world/page-model";
import { canalX, EYE_Y, eyeAt, FOV_Y, glide, liftFor, waterPoint, type EyeInput, type Glide } from "./camera-core";
import { BARGE_AHEAD, buildInstances, CANAL_SEED, layoutCanal, type Canal } from "./canal-core";
import { createCanalPlay, type CanalPlay } from "./canal-play";
import { createCanalRenderer, type CanalRenderer, type Drop, type Look, type Rgb } from "./canal-renderer";
import { createStageHost, StageError } from "./host";
import { journeyAt, LEG_M, MARKS } from "./journey-core";
import { CANAL_WEATHER, linearOf, mixRgb, nightLight } from "./night-core";
import { loadPlates } from "./plates";
import { createSwarm, SWARM_STEP_S, type Swarm } from "./swarm";

const PLATE_BASE = `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}assets/hub/voyage/firefly/`;

/** The step this browser settled on, so the next page of the session starts there. */
const STEP_KEY = "piichan-novels:voyage-step";
const POND_STEP_S = 1 / 60;
/** While the boat lies still, water and flashes need no more than this between two frames. */
const REST_MS = 1000 / 30;
/** Whatever the reader does keeps the full pace this long: rings, turns and the view have settled by then. */
const AWAKE_S = 2;
/** The page changes slowly beside the picture; cards and rhythm are looked at this often. */
const PLAY_STEP_S = 1 / 30;
const RIPPLE_REACH_M = 15;
/** Where a call from above the water is answered: this far ahead, and this far to either side. */
const CALL_AHEAD_M = 14;
const CALL_WIDE_M = 9;
/** Where the waterline crosses the first scene window, from its top. */
const PIER_WATERLINE = 0.8;
/** How bright the lamps of a coming boat burn: at rest, while its card is looked at, while the other one is. */
const BARGE_LIGHT = { rest: 1.1, on: 2, off: 0.5 };
/** A boat gives way to the reader's: this many metres to its own side by the time they meet. */
const GIVE_WAY_M = 4;
const TOUCH_S = 4.5;
/** Words that stand on the scene itself, without a panel of their own. */
const WORDS = [".hub-title-group", "#hub-library-title"];
/** The same, in elements as wide as the page: only the room their letters take counts. */
const LINES = [".hub-kicker", ".hub-footer-next", ".hub-footer-row"];
/** The shade behind them fades at its edge, so it starts this many px outside the words. */
const WORDS_ROOM = 14;
/** One stroke of the paddle, how fast the boat finds the middle again, and how far it may leave it. */
const STROKE = 1.1;
const DRIFT_PULL = 0.55;
const DRIFT_MAX_M = 1.1;
const LAMP: Rgb = [1, 0.47, 0.135];
const LANTERN_POWER = 5.4;
const WINDOW_POWER = 0.62;

type CanalEvent = "chorus" | "fish" | "meteor";
const EVENTS: readonly WorldEventDef<CanalEvent>[] = [
  { key: "chorus", everyS: 17, durationS: 4, firstAfterS: 1 },
  { key: "fish", everyS: 11, durationS: 1, firstAfterS: 3 },
  { key: "meteor", everyS: 150, durationS: 1.1, weather: ["clear"], firstAfterS: 25 },
];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number, to: number, rate: number, dt: number) => value + (to - value) * (1 - Math.exp(-rate * dt));
const smooth = (a: number, b: number, x: number) => {
  const u = clamp01((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/** From the first letters in an element to the last, without the buttons beside them. */
function lettersBox(selector: string): DOMRect | undefined {
  const letters = [...(document.querySelector(selector)?.childNodes ?? [])].filter((node) => node.textContent?.trim() && node.nodeName !== "BUTTON");
  if (letters.length === 0) return undefined;
  const range = document.createRange();
  range.setStartBefore(letters[0]);
  range.setEndAfter(letters[letters.length - 1]);
  return range.getBoundingClientRect();
}

export function mount(root: HTMLElement): HubSceneHandle {
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const asked = worldParams(params);
  const now = new Date();
  const numberParam = (name: string) => {
    const text = params.get(name);
    return text !== null && text.trim() !== "" && Number.isFinite(Number(text)) ? Number(text) : null;
  };
  const seed = Math.trunc(numberParam("seed") ?? fnv1a(`firefly:${isoWeek(now)}`)) >>> 0;
  const canalSeed = numberParam("seed") === null ? CANAL_SEED : seed;
  const held = numberParam("journey");
  const weather = pickWeather(CANAL_WEATHER, "firefly", localDay(now), asked.weather);
  const readClock = () => (asked.hour !== null ? nightAt(asked.hour) : nightClock(new Date()));

  const host = createStageHost(root);
  const { canvas, quality } = host;
  root.append(canvas);

  let renderer: CanalRenderer | null = null;
  let swarm: Swarm | null = null;
  let canal: Canal | null = null;
  let play: CanalPlay | null = null;
  let plates: Awaited<ReturnType<typeof loadPlates>> | null = null;

  /* ---------------------------------------------------------------- page */

  const last = MARKS.length - 1;
  const page = getPageModel();
  let range = 0;
  let pierLift = 0;
  let bargeLift = 0;
  let bargeMark = 0;
  let wordBoxes: ({ x: number; y: number; w: number; h: number } | undefined)[] = [];
  let pageDirty = true;
  let scrollPos = window.scrollY;

  const measure = () => {
    pageDirty = false;
    range = html.scrollHeight - innerHeight;
    // At the top of the page the houses and the waterline stand in the first scene window.
    const { stage, mid } = page.getSnapshot().windows;
    pierLift = stage.h > 0 ? Math.max(0, liftFor((stage.y + PIER_WATERLINE * stage.h) / innerHeight)) : 0;
    // With the second window in the middle of the screen, the coming boats float along its lower edge.
    const hull = EYE_Y / BARGE_AHEAD / (2 * Math.tan(FOV_Y / 2));
    bargeLift = liftFor(0.5 + mid.h / 2 / innerHeight - hull);
    bargeMark = journeyAt(mid.y + mid.h / 2 - innerHeight / 2, range);
    const boxes = [...WORDS.map((selector) => document.querySelector(selector)?.getBoundingClientRect()), ...LINES.map(lettersBox)];
    wordBoxes = boxes.map((box) => box && { x: box.x - WORDS_ROOM, y: box.y + scrollPos - WORDS_ROOM, w: box.width + 2 * WORDS_ROOM, h: box.height + 2 * WORDS_ROOM });
    if (!plates || !renderer || canal) return;
    canal = layoutCanal(MARKS, plates.set, canalSeed);
    const instances = buildInstances(canal, plates.set, canalSeed);
    renderer.setCanal(instances);
    swarm = createSwarm(instances.flies, instances.glowRows, seed);
  };
  const target = () => held ?? journeyAt(scrollPos, range);

  /* ---------------------------------------------------------------- state */

  const rng = createRng(seed ^ 0x3b1d);
  const director = createDirector(EVENTS, { seed, force: asked.event });
  const boat: Glide = { position: 0, velocity: 0 };
  const paddle = { at: 0, speed: 0 };
  const pointer = { x: 0, y: 0, toX: 0, toY: 0, moved: false, waterX: 0, waterZ: 0, on: false };
  const accent = { rgb: [0, 0, 0] as Rgb, amount: 0, to: 0 };
  const houses = new Float32Array(32);
  const words = new Float32Array(4 * (WORDS.length + LINES.length));
  const drops: Drop[] = [];
  const tint = [1, 0, 0];
  const bargeLight = [BARGE_LIGHT.rest, BARGE_LIGHT.rest];
  /** The coming boat whose card the reader looks at. */
  let hailed = -1;
  const touch: [number, number, number] = [0, 0, 0];
  let calls: { x: number; z: number; wet: boolean }[] = [];
  let t = 0;
  let awakeUntil = 0;
  let swarmClock = 0;
  let pondClock = 0;
  let playClock = 0;
  let lean = 0;
  let bowClock = 0;
  let bowSide = 1;
  let ringClock = 1.5;
  let drawn = false;
  let clock = readClock();
  let clockAt = 0;
  let meteor = { azimuth: 0, height: 0 };
  let look: Look | null = null;
  const eyeInput = (position: number): EyeInput => {
    const light = nightLight(clock, weather, 0);
    return {
      position,
      lean,
      drift: paddle.at,
      lift: pierLift * (1 - smooth(0, 0.6, position)) + bargeLift * (1 - smooth(0.2, 0.75, Math.abs(position - bargeMark))),
      open: smooth(last - 0.85, last, position),
      t,
      pointer,
      moonAzimuth: light.moonAzimuth,
      bob: 1,
    };
  };

  const wake = () => {
    awakeUntil = t + AWAKE_S;
  };
  const drifting = () => Math.abs(boat.velocity) > 0.002 || Math.abs(paddle.speed) > 0.02;

  /** Where those words are on the screen now. */
  const placeWords = () => {
    words.fill(0);
    wordBoxes.forEach((box, i) => {
      if (!box || box.y + box.h < scrollPos || box.y > scrollPos + innerHeight) return;
      const middle = [(box.x + box.w / 2) / innerWidth, 1 - (box.y - scrollPos + box.h / 2) / innerHeight];
      words.set([...middle, box.w / 2 / innerWidth, box.h / 2 / innerHeight], i * 4);
    });
  };

  /* ---------------------------------------------------------------- one frame */

  const compose = (dt: number): Look | null => {
    if (!canal) return null;
    const goal = target();
    if (drawn) glide(boat, goal, dt);
    else boat.position = goal;
    pointer.x = ease(pointer.x, pointer.toX, 2.2, dt);
    pointer.y = ease(pointer.y, pointer.toY, 2.2, dt);
    accent.amount = ease(accent.amount, accent.to, 1.7, dt);

    placeWords();
    const input = eyeInput(boat.position);
    paddle.speed += (-DRIFT_PULL * paddle.at - 1.1 * paddle.speed) * dt;
    paddle.at = Math.min(DRIFT_MAX_M, Math.max(-DRIFT_MAX_M, paddle.at + paddle.speed * dt));
    // The head turns a little towards the house the boat is passing, and with the paddle.
    let turn = paddle.speed * 0.8;
    for (const { side, stop } of canal.houses) turn += side * 0.6 * (1 - smooth(0.2, 0.8, Math.abs(boat.position - stop)));
    lean = drawn ? ease(lean, turn, 1.6, dt) : turn;
    input.lean = lean;
    const eye = eyeAt(input);

    if (t - clockAt > 20) {
      clock = readClock();
      clockAt = t;
    }
    const light = nightLight(clock, weather, input.open);
    const up = Math.cos(light.moonHeight);
    houses.fill(0);
    const canalHouses = canal.houses.length;
    // A coming story lights up its own boat; an open one colours the windows on the banks.
    tint[0] = ease(tint[0], hailed < 0 ? 1 : 0, 2.4, dt);
    canal.houses.forEach((house, i) => {
      houses.set([house.x, house.z, house.light, tint[0]], i * 4);
    });
    canal.barges.forEach((barge, i) => {
      const goal = hailed < 0 ? BARGE_LIGHT.rest : hailed === i ? BARGE_LIGHT.on : BARGE_LIGHT.off;
      bargeLight[i] = ease(bargeLight[i], goal, 2.4, dt);
      const aside = GIVE_WAY_M * (1 - smooth(4, 11.5, eye.at[2] - barge.z));
      const x = barge.x + barge.side * aside + 0.16 * Math.sin(t * 0.19 + i * 2);
      tint[1 + i] = ease(tint[1 + i], hailed === i ? 1 : 0, 2.4, dt);
      houses.set([x, barge.z, bargeLight[i], tint[1 + i]], (canalHouses + i) * 4);
    });
    touch[2] = Math.max(0, touch[2] - dt / TOUCH_S);

    const env: DirectorEnv = { visible: () => true, phase: clock.phase, weather, tier: quality().tier === "full" ? 0 : 1 };
    for (const event of director.step(t, dt, env)) {
      if (event.key === "chorus") {
        swarm?.chorus(t, eye.at[2], unity());
        play?.wave(t);
      }
      if (event.key === "meteor") meteor = { azimuth: eye.yaw + 0.05 + rng() * 0.35, height: 0.27 + rng() * 0.08 };
      if (event.key === "fish") {
        const z = eye.at[2] - 5 - rng() * 8;
        drops.push({ x: canalX(z) + (rng() - 0.5) * 6, z, radius: 0.16, push: -0.034 });
      }
    }
    const bend = eye.at[2] - 62;
    const reach = Math.hypot(canalX(bend) - eye.at[0], 62);
    const fall = director.progress("meteor", t);
    const accentLight = mixRgb([0, 0, 0], accent.rgb, accent.amount);
    const flicker = 0.93 + 0.05 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 12.7);
    return {
      t,
      eye,
      moonDir: [Math.sin(light.moonAzimuth) * up, Math.sin(light.moonHeight), -Math.cos(light.moonAzimuth) * up],
      moon: light.moon,
      airLow: light.airLow,
      airHigh: light.airHigh,
      accent: accentLight,
      accentShare: accent.amount,
      window: LAMP.map((c) => c * WINDOW_POWER) as [number, number, number],
      lantern: LAMP.map((c) => c * LANTERN_POWER * flicker) as [number, number, number],
      flicker,
      mist: light.mist,
      chop: light.chop,
      wind: light.wind,
      stars: light.stars,
      cloud: light.cloud,
      rain: light.rain * (0.55 + 0.45 * Math.sin(t * 0.09)),
      shafts: light.shafts,
      meteor: fall < 0 ? [0, 0, 0, 0] : [meteor.azimuth - 0.34 * fall, meteor.height - 0.2 * fall, fall, 0.17],
      houses,
      core: [(canalX(bend) - eye.at[0]) / reach, 0.012, -62 / reach],
      coreLight: 1 - input.open,
      words,
      touch,
      swing: [-(lean * 0.075 + pointer.x * 0.02) * 2.5 + 0.012 * Math.sin(t * 0.53), 0.010 * Math.sin(t * 0.81 + 0.6)],
    };
  };

  /** 0 at arrival, where every tree has its own time, 1 at the landing, where they share one. */
  const unity = () => clamp01(boat.position / last);

  /** The water under a point of the screen (viewport CSS px); above the water, the canal ahead on that side. */
  const waterAt = (x: number, y: number, reach: number) => {
    if (!look) return null;
    const nx = (x / innerWidth) * 2 - 1;
    return waterPoint(look.eye, canvas.width / canvas.height, nx, 1 - (y / innerHeight) * 2, reach);
  };
  const spotAt = (x: number, y: number) => {
    const hit = waterAt(x, y, 40);
    if (hit || !look) return hit;
    const z = look.eye.at[2] - CALL_AHEAD_M;
    return { x: canalX(z) + ((x / innerWidth) * 2 - 1) * CALL_WIDE_M, z };
  };

  /** What touches the water this frame. */
  const stir = (frame: Look, dt: number) => {
    const at = frame.eye.at;
    if (pointer.moved && pointer.on) {
      pointer.moved = false;
      const hit = waterPoint(frame.eye, canvas.width / canvas.height, pointer.toX, pointer.toY, RIPPLE_REACH_M);
      if (hit) {
        const run = Math.hypot(hit.x - pointer.waterX, hit.z - pointer.waterZ);
        if (run > 0.22) {
          drops.push({ x: hit.x, z: hit.z, radius: 0.13, push: -Math.min(0.016, 0.005 + run * 0.006) });
          pointer.waterX = hit.x;
          pointer.waterZ = hit.z;
        }
      }
    }
    for (const call of calls) {
      if (call.wet) {
        drops.push({ x: call.x, z: call.z, radius: 0.17, push: -0.06 });
        touch[0] = call.x;
        touch[1] = call.z;
        touch[2] = 1;
      }
      swarm?.call(t, call.x, call.z);
    }
    calls = [];
    // The bow parts the water: a slow wake even while the boat only drifts.
    const speed = 0.35 + Math.abs(boat.velocity) * LEG_M;
    bowClock -= dt * Math.min(6, speed);
    if (bowClock <= 0) {
      bowClock = 0.5;
      bowSide = -bowSide;
      drops.push({ x: at[0] + bowSide * 0.5, z: at[2] - 3.2, radius: 0.2, push: -Math.min(0.03, 0.007 + speed * 0.003) });
    }
    ringClock -= dt * (1 + 34 * frame.rain);
    if (ringClock <= 0) {
      ringClock = 1.6 + rng() * 3.4;
      const z = at[2] - 3 - rng() * 11;
      drops.push({ x: canalX(z) + (rng() - 0.5) * 9, z, radius: 0.11, push: -0.012 - 0.008 * rng() });
    }
  };

  const draw = (dt: number): boolean => {
    if (!renderer) return false;
    if (pageDirty) measure();
    if (!swarm) return false;
    t += dt;
    look = compose(dt);
    drawn = look !== null;
    if (!look) return false;
    stir(look, dt);
    playClock += dt;
    if (playClock >= PLAY_STEP_S) {
      play?.step(t, playClock);
      playClock = 0;
    }
    const beat = play?.rhythm() ?? null;
    const spot = beat && spotAt(beat.x, beat.y);
    // The model runs at a fixed rate; the shader reads the flash curves at the frame's own time.
    for (swarmClock += dt; swarmClock >= SWARM_STEP_S; swarmClock -= SWARM_STEP_S) {
      swarm.step(t - swarmClock + SWARM_STEP_S, look.eye.at[2], unity(), beat && spot && { driver: beat.driver, ...spot });
    }
    pondClock = Math.min(pondClock + dt, POND_STEP_S * 3);
    const pondSteps = Math.floor(pondClock / POND_STEP_S);
    pondClock -= pondSteps * POND_STEP_S;
    renderer.render(look, swarm, pondSteps > 0 ? drops.splice(0, 8) : [], pondSteps);
    return true;
  };

  /* ---------------------------------------------------------------- input */

  const onAttention = ({ slug }: HubEventMap["hub:attention"]) => {
    wake();
    const { cards } = page.getSnapshot();
    const card = cards.find((entry) => entry.slug === slug);
    hailed = card && card.kind !== "open" ? cards.filter((entry) => entry.kind !== "open").indexOf(card) : -1;
    const rgb = card ? linearOf(card.accent) : null;
    accent.to = rgb ? 1 : 0;
    if (rgb) accent.rgb = accent.amount < 0.05 ? rgb : mixRgb(accent.rgb, rgb, 0.8);
  };

  const callFrom = (x: number, y: number) => {
    wake();
    const spot = spotAt(x, y);
    if (spot) calls.push({ ...spot, wet: waterAt(x, y, 40) !== null });
  };
  play = createCanalPlay(
    page,
    bus,
    {
      call: callFrom,
      ring(x, y) {
        wake();
        const spot = spotAt(x, y);
        if (spot) drops.push({ ...spot, radius: 0.17, push: -0.05 });
      },
      paddle(side) {
        wake();
        paddle.speed += side * STROKE;
        if (!look) return;
        const [x, , z] = look.eye.at;
        // The blade enters on the other side and leaves two rings behind.
        for (const step of [0, 1]) drops.push({ x: x - side * 0.95, z: z - 2.6 + step * 0.9, radius: 0.24, push: -0.05 });
      },
      chorus() {
        if (look) swarm?.chorus(t, look.eye.at[2], unity());
      },
    },
    rng,
  );

  const place = (event: PointerEvent) => {
    pointer.toX = (event.clientX / innerWidth) * 2 - 1;
    pointer.toY = 1 - (event.clientY / innerHeight) * 2;
  };
  addEventListener(
    "pointermove",
    (event) => {
      place(event);
      wake();
      pointer.moved = true;
      pointer.on = true;
    },
    host.listen,
  );
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      pointer.on = false;
      pointer.toX = 0;
      pointer.toY = 0;
    },
    host.listen,
  );
  addEventListener(
    "click",
    (event) => {
      const hit = event.target as Element | null;
      if (!look || host.modalOpen || hit?.closest("a, button, input, select, textarea, label, summary, dialog, [role], [tabindex]")) return;
      callFrom(event.clientX, event.clientY);
    },
    host.listen,
  );
  addEventListener(
    "scroll",
    () => {
      scrollPos = window.scrollY;
      wake();
    },
    host.listen,
  );
  host.onEnd(bus.on("hub:attention", onAttention));
  const attention = bus.last("hub:attention");
  if (attention) onAttention(attention);

  return host.open({
    key: "firefly",
    flag: "__fireflyBgInitialized",
    stepKey: STEP_KEY,
    layout() {
      pageDirty = true;
    },
    async build(gpu, signal) {
      try {
        plates = await loadPlates(PLATE_BASE, signal);
      } catch (error) {
        throw new StageError("plates", error);
      }
      const roomy = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) > 4;
      const made = await createCanalRenderer(gpu, plates, roomy ? 1280 : 1024);
      renderer = made;
      return {
        resize: (width, height, { scale, tier }) => made.resize(width, height, scale, tier === "full"),
        draw,
        gpuMs: made.gpuMs,
        dispose: made.dispose,
      };
    },
    restMs: () => (t > awakeUntil && !drifting() ? REST_MS : 0),
    rest: () => play?.rest(),
    dispose: () => play?.dispose(),
  });
}
