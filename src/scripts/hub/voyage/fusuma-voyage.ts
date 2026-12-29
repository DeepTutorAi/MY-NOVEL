// The painted rooms as a GPU scene (theme `fusuma`, src/plan/hub/voyage-spec.md): scrolling the page is the way through
// four rooms with doors of gold leaf, one for each season, and out to a view of the mountain before sunrise. The pointer
// carries a candle. FusumaBackground.astro mounts this; where it cannot run, still pictures of the rooms take its place.

import { createRng } from "../../_shared/scene-runtime";
import { bus } from "../world/bus";
import { isoWeek } from "../world/calendar-core";
import { fnv1a } from "../world/geom";
import { getPageModel } from "../world/page-model";
import type { HubSceneHandle } from "../world/types";
import { createDirector, nightClock, worldParams, type DirectorEnv, type WorldEventDef } from "../world/world-core";
import { createStageHost, StageError } from "./host";
import { linearOf } from "./night-core";
import { loadImages } from "./plates";
import { BIT_STRIDE, createAir, CRANES_S, MAX_BITS } from "./rooms-air";
import { candleAt, clamp, doorZ, flicker, hitAt, lampAt, roomAt, ROOMS, SEASONS, stillAt, viewAt, walkAt, type PageShape, type Rgb, type Vec3, type View } from "./rooms-core";
import { createRoomsPlay, type Place } from "./rooms-play";
import { createRoomsRenderer, LAMPS, RINGS, type RoomsRenderer } from "./rooms-renderer";

const BASE = `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}assets/hub/voyage/fusuma/`;
/** Nobody acts: petals and flames need no more than this between two frames. */
const REST_MS = 1000 / 30;
const AWAKE_S = 2;
/** How fast the reader follows the page, and the candle the pointer. */
const WALK_RATE = 7.5;
const HAND_RATE = 5.5;
/** Height of the footer's boards above its first line (fusuma.css). */
const BOARDS_PX = 24;
const RING_S = 2.4;
const MAX_WIND = 2.4;

type RoomsEvent = "draught" | "cranes";
const EVENTS: readonly WorldEventDef<RoomsEvent>[] = [
  { key: "draught", everyS: 60, durationS: 5, firstAfterS: 12 },
  { key: "cranes", everyS: 75, durationS: CRANES_S, window: "ground", firstAfterS: 2 },
];

const files = (room: number) => ["left", "end", "right", "rise"].map((part) => `${BASE}${SEASONS[room]}-${part}.avif`);

export function mount(root: HTMLElement): HubSceneHandle {
  const html = document.documentElement;
  const asked = worldParams(new URLSearchParams(location.search));
  const seed = fnv1a(`fusuma:${isoWeek(new Date())}`);
  const host = createStageHost(root);
  root.append(host.canvas);
  const page = getPageModel();
  const air = createAir(createRng(seed ^ 0x51ed));
  const director = createDirector(EVENTS, { seed, force: asked.event });

  /* ---------------------------------------------------------------- the page */

  let shape: PageShape | null = null;
  let pageDirty = true;
  let scroll = scrollY;
  let ground = { y: 0, h: 0 };

  const measure = () => {
    pageDirty = false;
    const { windows, parts, cards } = page.getSnapshot();
    const top = parts.picker ?? parts.chip;
    const over = Math.max(0, ...cards.map(({ rect }) => rect.y + rect.h));
    const boards = document.querySelector(".hub-footer-next")?.getBoundingClientRect().top;
    const under = boards === undefined ? windows.ground.y + windows.ground.h : boards + scrollY - BOARDS_PX;
    ground = { y: over, h: under - over };
    shape = {
      w: innerWidth,
      h: innerHeight,
      range: Math.max(1, html.scrollHeight - innerHeight),
      mid: windows.mid.y + windows.mid.h / 2,
      ground: (over + under) / 2,
      bar: top ? top.y + top.h / 2 : 72,
    };
  };

  /* ---------------------------------------------------------------- state */

  let t = 0;
  let awakeUntil = 0;
  let begun = false;
  let z = 0;
  let view: View | null = null;
  let phase = nightClock(new Date()).phase;
  const aim = { x: 0.68, y: 0.42 };
  const hand = { x: 0.68, y: 0.42 };
  let flare = 0;
  let wind = 0;
  let drift = 0;
  let dawn = 0;
  const accent = { rgb: [1, 0.72, 0.38] as Rgb, share: 0, of: "" };
  const rings: { at: Vec3; born: number }[] = [];
  const lamps = new Float32Array(4 * LAMPS);
  const ringPlaces = new Float32Array(4 * RINGS);
  const ringLight = new Float32Array(RINGS);
  const pieces = new Float32Array(MAX_BITS * BIT_STRIDE);

  const wake = (seconds = AWAKE_S) => {
    awakeUntil = Math.max(awakeUntil, t + seconds);
  };

  const blow = (side: -1 | 1, strength = 1.2) => {
    wind = clamp(wind + side * strength, -MAX_WIND, MAX_WIND);
    wake(3);
  };

  /** A wall answers with light and a handful of its season, the open sky with a lantern. */
  const touch = ({ x, y }: Place) => {
    if (!view) return;
    const hit = hitAt(view, x, y);
    wake(4);
    if (hit.part === "sky") return air.release(hit.at, t);
    if (hit.part === "wall") {
      rings.push({ at: hit.at, born: t });
      if (rings.length > RINGS) rings.shift();
    }
    air.burst(hit.at, hit.face, hit.room, t);
  };

  const play = createRoomsPlay(page, bus, { touch, blow });
  let renderer: RoomsRenderer | null = null;

  const ease = (value: number, to: number, rate: number, dt: number) => value + (to - value) * (1 - Math.exp(-rate * dt));

  /** Two lamps in the reader's room, two in the next. */
  const lightLamps = () => {
    const room = roomAt(z);
    for (let i = 0; i < LAMPS; i += 1) {
      const where = room + (i >> 1);
      const level = where < ROOMS ? flicker(t, where * 2 + i) * (1 + 0.55 * flare - 0.10 * Math.min(1, Math.abs(wind)) * (1 + Math.sin(t * 17 + i))) : 0;
      lamps.set([...lampAt(Math.min(where, ROOMS - 1), i % 2 === 0 ? -1 : 1), level], i * 4);
    }
  };

  const spreadRings = () => {
    ringLight.fill(0);
    rings.forEach(({ at, born }, i) => {
      const age = t - born;
      if (age > RING_S) return;
      ringPlaces.set([...at, 0.1 + 1.5 * (1 - Math.exp(-1.1 * age)) * 1.35], i * 4);
      ringLight[i] = 1.1 * (1 - age / RING_S) ** 1.6 * Math.min(1, age * 9);
    });
  };

  const happen = (dt: number) => {
    const inWindow = ground.y + ground.h > scroll && ground.y < scroll + innerHeight;
    const env: DirectorEnv = { visible: (name) => name !== "ground" || inWindow, phase, weather: "clear", tier: host.quality().tier === "full" ? 0 : 1 };
    for (const { key } of director.step(t, dt, env)) if (key === "draught") blow(t % 2 < 1 ? -1 : 1, 1.7);
  };

  const draw = (dt: number): boolean => {
    if (!renderer) return false;
    if (pageDirty) measure();
    if (!shape) return false;
    t += dt;
    happen(dt);
    const to = walkAt(scroll, shape);
    z = begun ? ease(z, to, WALK_RATE, dt) : to;
    begun = true;
    hand.x = ease(hand.x, aim.x, HAND_RATE, dt);
    hand.y = ease(hand.y, aim.y, HAND_RATE, dt);
    flare = ease(flare, play.flare(t), 4, dt);
    wind *= Math.exp(-0.9 * dt);
    drift += wind * dt;
    dawn = ease(dawn, z > doorZ(ROOMS - 1) - 2.6 ? 1 : 0, 0.045, dt);

    const colour = play.accent();
    if (colour && colour !== accent.of) {
      accent.of = colour;
      accent.rgb = linearOf(colour) ?? accent.rgb;
    }
    accent.share = ease(accent.share, colour ? 1 : 0, 2, dt);

    view = viewAt(z, shape, { x: hand.x * 2 - 1, y: hand.y * 2 - 1 });
    root.dataset.room = String(stillAt(z));
    lightLamps();
    spreadRings();
    play.step(t, hand);
    renderer.render({
      t,
      view,
      candle: candleAt(view, hand.x * shape.w, hand.y * shape.h),
      lamps,
      accent: accent.rgb,
      accentShare: accent.share,
      rings: ringPlaces,
      ringLight,
      bits: pieces,
      bitCount: air.write(pieces, { t, z, eye: view.eye, drift, wind, read: play.read(), cranes: director.progress("cranes", t) }),
      dawn,
    });
    return true;
  };

  /* ---------------------------------------------------------------- what the reader does */

  addEventListener(
    "pointermove",
    (event) => {
      aim.x = event.clientX / innerWidth;
      aim.y = event.clientY / innerHeight;
      wake(1);
    },
    host.listen,
  );
  addEventListener(
    "scroll",
    () => {
      scroll = scrollY;
      wake();
    },
    host.listen,
  );
  addEventListener(
    "click",
    (event) => {
      const hit = event.target as Element | null;
      if (host.modalOpen || hit?.closest("a, button, input, select, textarea, label, summary, dialog, [role], [tabindex]")) return;
      touch({ x: event.clientX, y: event.clientY });
    },
    host.listen,
  );

  return host.open({
    key: "fusuma",
    flag: "__fusumaBgInitialized",
    stepKey: "piichan-novels:rooms-step",
    layout() {
      pageDirty = true;
      phase = nightClock(new Date()).phase;
    },
    async build(gpu, signal) {
      const first = await loadImages([`${BASE}pieces.avif`, ...files(0)], signal).catch((error: unknown) => {
        throw new StageError("plates", error);
      });
      const made = await createRoomsRenderer(gpu, first[0]);
      await made.addRoom(0, first.slice(1));
      renderer = made;
      // The other rooms follow in the order of the way. Without its picture a wall stays plain gold.
      void (async () => {
        try {
          for (let room = 1; room < ROOMS; room += 1) await made.addRoom(room, await loadImages(files(room), signal));
          made.addLand((await loadImages([`${BASE}fuji.avif`], signal))[0]);
        } catch (error) {
          if (!signal.aborted) console.error(error);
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
    dispose() {
      play.dispose();
      delete root.dataset.room;
    },
  });
}
