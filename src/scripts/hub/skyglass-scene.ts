// Skyglass hub scene on the kit (spec 3.2, re-keyed dark for reading at night): a glass city
// at blue hour under a sunlit orbital ring. Scrolling carries the sky into full night, the far
// city lights up from reading progress, the lobby mobile turns toward the attended novel, a
// capsule crosses the sky-bridge and the plaza pool mirrors the night. Loaded lazily by
// SkyglassBackground.

import { createNoise2D, createRng } from "../_shared/scene-runtime";
import { mistTile } from "./scene-paint";
import {
  GLINT_BEAT_MS,
  GLINT_MS,
  INTRO_MS,
  LOUVRE_SETTLE_MS,
  PAL,
  STILL_P,
  VANE_STEP,
  WindowScheduler,
  callCapsule,
  capsuleAt,
  cityLayout,
  cityPlane,
  cityShare,
  createCapsule,
  createMobile,
  daylightTarget,
  duskVis,
  frontAngle,
  hex,
  impulse,
  layoutFacade,
  litTarget,
  louvreAt,
  mix,
  pageRange,
  placeSun,
  restPsi,
  ringGeometry,
  ringPoint,
  ringShadow,
  setLouvre,
  skyStops,
  stepDaylight,
  stepMobile,
  sunAngle,
  type CityTower,
  type CityWindow,
  type Facade,
  type Louvre,
  type Mobile,
  type Range,
  type RGB,
  type Ring,
  type SkyStops,
  type StageAction,
  type SunPlace,
} from "./skyglass-core";
import {
  bandSprite,
  ditherTile,
  drawCityWindows,
  drawFacade,
  drawGround,
  drawLouvres,
  drawMid,
  drawRing,
  drawStage,
  glassGradient,
  glowSprite,
  paintCityLayer,
  paintPool,
  paintSky,
  type VaneInfo,
} from "./skyglass-paint";
import {
  LINER_DESCENT,
  createElevators,
  createFlock,
  createStars,
  createWalkers,
  drawCloudSea,
  drawElevators,
  drawFlock,
  drawPlaza,
  drawRingSignal,
  drawStars,
  drawTether,
  nightLift,
  paintCloudBank,
  placeTether,
  residentDensity,
  starAmount,
  stepElevators,
  stepWalkers,
  type Elevator,
  type Tether,
} from "./skyglass-life";
import { clamp, fnv1a, lerp, pointInRect, smoothstep } from "./world/geom";
import { localDay } from "./world/calendar-core";
import { collectPlanes, createHubScene } from "./world/kit";
import { createDirector, type DirectorEnv, type WorldEventDef } from "./world/world-core";
import type {
  BindOptions,
  HubBuildContext,
  HubContexts,
  HubFrame,
  HubPlanes,
  HubSceneHandle,
  HubSceneHooks,
  PageSnapshot,
  Rect,
  Surface,
} from "./world/types";

/** One static plane: the sky, at parallax 0 and half resolution. */
const STATICS = [{ parallax: 0 }];

/** Reduced motion or the pause switch (the kit also draws held frames outside still mode). */
const motionStill = () =>
  typeof document !== "undefined" &&
  (document.documentElement.dataset.hubMotion === "still" || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
const FACADE_RATE = 0.35;
const RING_RATE = 0.03;

/** The city's weather, picked once a day: clear, a sea of low cloud round the towers, or a hazy night. */
const WEATHER = { clear: 5, "cloud-sea": 3, haze: 2 } as const;

type SkyEvent = "signal" | "murmuration" | "liner";
/** A station signal round the ring, starlings over the afterglow at dusk and dawn, the liner down the tether. */
const EVENTS: readonly WorldEventDef<SkyEvent>[] = [
  { key: "signal", everyS: 80, durationS: 5 },
  { key: "murmuration", everyS: 240, durationS: 40, window: "stage", phases: ["dusk", "evening", "predawn"], weather: ["clear", "haze"], heavy: true, firstAfterS: 20 },
  { key: "liner", everyS: 540, durationS: 36, big: true, firstAfterS: 45 },
];

export function mount(root: HTMLElement, options: Partial<BindOptions> = {}): HubSceneHandle | null {
  const planes = collectPlanes(root, STATICS);
  if (!planes) return null;
  return createHubScene("skyglass", planes, (ctx) => buildSkyglass(ctx, planes), options);
}

/** `now` is the wall clock behind the louvres, glint, capsule and window fades; tests pass the kit's fake clock. */
export function buildSkyglass(ctx: HubBuildContext, planes: HubPlanes, now: () => number = () => performance.now()): HubSceneHooks {
  const { out, surfaces, page } = ctx;
  const skyCanvas = planes.statics[0]?.canvas;
  const skyG = skyCanvas?.getContext("2d");
  if (!skyCanvas || !skyG) throw new Error("skyglass: the sky plane has no 2d context");
  const create = (w: number, h: number) => surfaces.create(w, h);
  const rng = createRng(ctx.seed);
  const daySeed = (ctx.seed ^ fnv1a(localDay(ctx.now))) >>> 0;
  const dayRng = createRng(daySeed);
  const tilt = dayRng() * 2 - 1;

  const dither = ditherTile(create, rng);
  const ditherPattern = skyG.createPattern(dither.canvas, "repeat");
  const halo = glowSprite(create, 256, PAL.horizon, 0.5);
  const warm = glowSprite(create, 128, PAL.window, 0.55);
  const gold = glowSprite(create, 128, hex("#e9c3a0"), 0.42);
  const glint = bandSprite(create, 120, 0.72);
  const shine = bandSprite(create, 280, 0.24);
  const cloudNoise = createNoise2D(daySeed);
  const hazeNoise = createNoise2D(daySeed ^ 0x9e3779b9);
  // Cloud and haze tiles are noise fields: painted in idle steps so the mount stays short.
  const cirrus: HTMLCanvasElement[] = [];
  const haze: HTMLCanvasElement[] = [];
  const tile = (list: HTMLCanvasElement[], noise: (x: number, y: number) => number, color: string, alpha: number) => () => {
    const [r, g, b] = hex(color);
    list.push(mistTile(noise, r, g, b, alpha, create));
  };
  const weather = ctx.world.weather(WEATHER);
  const sea: HTMLCanvasElement[] = [];
  ctx.paint.run("skyglass:tiles", [
    tile(cirrus, cloudNoise, "#7d6a80", 150),
    tile(cirrus, cloudNoise, "#4a5574", 150),
    tile(cirrus, cloudNoise, "#2e3852", 150),
    tile(haze, hazeNoise, "#6f5c6c", 100),
    tile(haze, hazeNoise, "#2c3550", 100),
    ...(weather === "cloud-sea"
      ? [
          () => {
            const bank = create(640, 150);
            paintCloudBank(bank.canvas, bank.g, cloudNoise);
            sea.push(bank.canvas);
          },
        ]
      : []),
  ]);

  // The city's own life: the night clock, the day's weather and the events it plays.
  let clock = ctx.world.clock();
  let clockAt = 0;
  const director = createDirector(EVENTS, { seed: ctx.seed, force: ctx.world.forceEvent });
  const stars = createStars(90, createRng(ctx.seed ^ 0x57a5));
  const flock = createFlock(110, createRng(ctx.seed ^ 0xf10c));
  const walkers = createWalkers(2, createRng(ctx.seed ^ 0x3a1c));
  const lifeRng = createRng(ctx.seed ^ 0x11fe);
  let elevators: Elevator[] = [];
  let tether: Tether | null = null;
  /** The tether's viewport span at the last drawn frame, for taps. */
  let tetherSpan = { top: 0, bottom: 0 };
  /** Mean roof line of the two nearer layers (strip coordinates): the cloud sea rises to just below it. */
  let cityMidTop = 0;
  let linerWas = -1;
  let lastT = 0;
  let lastEnv: DirectorEnv | null = null;
  /** The sky's phase: the scroll's blue hour to night, darkened further by the real night. */
  const skyPhase = (scrollPhase: number) => Math.max(scrollPhase, nightLift(clock.night));

  let W = 0;
  let H = 0;
  let snap: PageSnapshot;
  let range: Range;
  let ring: Ring;
  let ringHoles: Rect[] = [];
  let sun: SunPlace;
  let facade: Facade;
  let city: ReturnType<typeof cityPlane>;
  let towers: CityTower[] = [];
  let windows: CityWindow[] = [];
  let scheduler = new WindowScheduler([]);
  let cityEarly: Surface | null = null;
  let cityNight: Surface | null = null;
  let cityTop = 0;
  let cityReadyAt = Number.NaN;
  let pool: Surface | null = null;
  let poolKey = "";
  let share = 0;
  let vanes: VaneInfo[] = [];
  let upcoming: RGB[] = [];
  let mobile: Mobile = createMobile(6, rng);

  const spring = { x: 0, v: 0 };
  let p = 0;
  let skyKey = "";
  let glassKey = "";
  let glass: CanvasGradient | null = null;
  let lastRoot = "";
  let attended: string | null = null;
  let held: string | null = null;
  let glowSlug: string | null = null;
  let glowAt = -Infinity;
  let focusAmt = 0;
  let glintAt = -Infinity;
  let glintBeatAt = -Infinity;
  let introAt = Number.NaN;
  let stillTurns = 0;
  let midDirty = false;
  const capsule = createCapsule(now(), rng);
  let capsulePos = { u: capsule.at as number, moving: false };
  const louvre: Louvre = { from: 0, to: 0, at: -Infinity };

  const cards = () => snap.cards;
  const focusIndex = () => {
    const slug = attended ?? held;
    return slug ? cards().findIndex((c) => c.slug === slug) : -1;
  };

  /* ------------------------------------------------------------ composition */

  const compose = (s: PageSnapshot) => {
    snap = s;
    range = pageRange(s);
    city = cityPlane(range);
    ring = ringGeometry(s, tilt);
    const heroBottom = range.heroBottom;
    ringHoles = s.holes.filter((r) => r.y < heroBottom);
    sun = placeSun(s);
    facade = layoutFacade(s, createRng(ctx.seed ^ 0x51), sun);
    share = cityShare(s.cards);
    vanes = s.cards.slice(0, 6).map((c) => ({ tint: mix(hex(c.accent), PAL.pearl, 0.5), kind: c.kind, read: c.finished ? 1 : clamp(c.read ?? 0, 0, 1) }));
    upcoming = s.cards.filter((c) => c.kind === "upcoming").slice(0, 2).map((c) => hex(c.accent));
    if (mobile.vanes.length !== vanes.length) mobile = createMobile(vanes.length, rng);
    glassKey = "";
    poolKey = "";
    placeLife();
  };

  /** The tether lands in the right gutter, so it needs both the ring (layout) and the towers (size). */
  function placeLife() {
    const wide = snap.mode !== "phone" && snap.mode !== "landscape-short";
    tether = wide && towers.length ? placeTether(ring, towers, snap.shell.x + snap.shell.w, W) : null;
  }
  compose(page.getSnapshot());

  const buildCity = () => {
    if (cityEarly) surfaces.release(cityEarly);
    if (cityNight) surfaces.release(cityNight);
    const stripH = Math.ceil(H * 0.69);
    const width = Math.ceil(W);
    const cr = createRng(ctx.seed ^ 0xc17);
    cityTop = H * 0.08;
    const laid = cityLayout(width, stripH, cityTop + H * 0.06, cr);
    towers = laid.towers;
    windows = laid.windows;
    elevators = createElevators(towers, stripH, 5, createRng(ctx.seed ^ 0xe1e7));
    const nearer = towers.filter((tw) => tw.layer > 0);
    cityMidTop = nearer.length ? nearer.reduce((sum, tw) => sum + tw.top, 0) / nearer.length : stripH * 0.5;
    placeLife();
    scheduler = new WindowScheduler(windows.map((w) => w.region));
    scheduler.compose(litTarget(windows.length, share, duskVis(skyPhase(p))));
    cityEarly = create(width, stripH);
    cityNight = create(width, stripH);
    cityReadyAt = Number.NaN;
    const early = cityEarly;
    const night = cityNight;
    // Residents' lights follow the night clock at the time the strips are painted.
    const residents = residentDensity(clock.night);
    ctx.paint.run(
      `city:${width}x${stripH}`,
      ([0, 1, 2] as const).map((layer) => () => {
        paintCityLayer(early.g, towers, layer, false, stripH, residents);
        paintCityLayer(night.g, towers, layer, true, stripH, residents);
      }),
      () => {
        cityReadyAt = now();
        poolKey = "";
      },
    );
  };

  const horizonY = (scrollY: number, still: boolean) => city.top + (still ? 0 : -city.rate * scrollY) + H * 0.16;

  /** Afterglow strength: clear at blue hour, a trace by night. */
  const afterglow = (phase: number) => 1 - 0.8 * clamp(phase, 0, 1);

  /** Repaints the half-resolution sky plane when the sky phase or the horizon moved. */
  const ensureSky = (still: boolean, phase: number, hz: number) => {
    const key = still ? `still:${W}x${H}` : `${W}x${H}:${Math.round(phase * 300)}:${Math.round(hz / 2)}`;
    if (key === skyKey) return;
    skyKey = key;
    paintSky(skyG, skyCanvas.width, skyCanvas.height, W, H, { stops: skyStops(phase), span: hz, sunX: sun.x, horizonY: hz, warm: afterglow(phase) }, ditherPattern);
  };

  const sizeSky = () => {
    const w = Math.max(1, Math.ceil(W / 2));
    const h = Math.max(1, Math.ceil(H / 2));
    if (skyCanvas.width !== w || skyCanvas.height !== h) {
      skyCanvas.width = w;
      skyCanvas.height = h;
    }
    skyKey = "";
  };

  /* ------------------------------------------------------------ the fixed sky */

  const hidden = (scrollY: number) => (x: number, y: number) => {
    const yDoc = y + scrollY;
    if (page.isCovered(x, yDoc, 12)) return true;
    for (const r of ringHoles) if (pointInRect(r, x, yDoc, 12)) return true;
    return false;
  };

  const drawSky = (g: CanvasRenderingContext2D, f: HubFrame, phase: number, still: boolean, t: number) => {
    // Parallax offsets hold at 0 in the still; page rects always follow the real scroll.
    const scrollY = still ? 0 : f.scrollY;
    const hz = horizonY(f.scrollY, still);
    const stops: SkyStops = skyStops(phase);
    const span = hz;
    const dusk = duskVis(phase);
    const intro = Number.isNaN(introAt) || still ? 1 : smoothstep(0, 1, (t - introAt) / INTRO_MS);
    const fine = !snap.viewport.coarse && f.pointer.active && f.pointer.type === "mouse" && !still;

    // The set sun's afterglow low over the horizon: it breathes (20 s, 4 percent) and leans toward a fine pointer.
    const breathe = still ? 1 : 1 + 0.04 * Math.sin((f.t * Math.PI * 2) / 20);
    const shift = fine ? clamp(((f.pointer.x - sun.x) / Math.max(1, W)) * 12, -6, 6) : 0;
    const hs = Math.max(W, H) * 0.42 * breathe;
    g.globalAlpha = intro * 0.4 * afterglow(phase);
    g.drawImage(halo, sun.x + shift - hs / 2, hz - hs * 0.32, hs, hs * 0.5);
    g.globalAlpha = 1;

    const covered = hidden(f.scrollY);
    g.globalAlpha = intro;
    drawStars(g, stars, W, H, -0.02 * scrollY, starAmount(phase, weather === "haze"), still ? 0 : f.t, covered);
    g.globalAlpha = 1;

    drawRing(g, {
      ring,
      dy: -RING_RATE * scrollY,
      shadow: ringShadow(still ? STILL_P : phase),
      p: still ? STILL_P : phase,
      alpha: intro,
      bead: still ? 0.62 : (f.t / 180) % 1,
      hidden: covered,
      W,
    });
    const signal = still ? -1 : director.progress("signal", f.t);
    if (signal >= 0) drawRingSignal(g, ring, -RING_RATE * scrollY, signal, covered, intro);

    const bands = f.tier >= 1 ? 1 : 2;
    const tint = phase * 2;
    const k = Math.min(1, Math.floor(tint));
    const mixT = clamp(tint - k, 0, 1);
    for (let b = 0; b < (cirrus.length === 3 ? bands : 0); b++) {
      const tw = 256 * Math.max(3, W / 380) * (b ? 1.3 : 1);
      const th = 64 * (b ? 3.2 : 2.4);
      const y = H * (b ? 0.2 : 0.06) - scrollY * 0.02;
      const off = -(((f.t * (b ? 2.2 : 3.6)) % tw) + tw) % tw;
      for (const [tile, a] of [
        [cirrus[k], (1 - mixT) * (b ? 0.8 : 1)],
        [cirrus[Math.min(2, k + 1)], mixT * (b ? 0.8 : 1)],
      ] as const) {
        if (a < 0.02) continue;
        g.globalAlpha = a * intro;
        for (let x = off; x < W; x += tw) g.drawImage(tile, x, y, tw + 1, th);
      }
    }
    g.globalAlpha = 1;

    const cityY = city.top - (still ? 0 : city.rate * f.scrollY);
    const cityAlpha = Number.isNaN(cityReadyAt) ? 0 : still ? 1 : clamp((t - cityReadyAt) / 600, 0, 1);
    if (cityEarly && cityNight && cityAlpha > 0) {
      const nightMix = smoothstep(0.12, 0.9, phase);
      if (nightMix < 0.98) {
        g.globalAlpha = cityAlpha;
        g.drawImage(cityEarly.canvas, 0, cityY, W, cityEarly.canvas.height);
      }
      if (nightMix > 0.02) {
        g.globalAlpha = cityAlpha * nightMix;
        g.drawImage(cityNight.canvas, 0, cityY, W, cityNight.canvas.height);
      }
      g.globalAlpha = cityAlpha;
      drawCityWindows(g, windows, (i) => scheduler.alpha(i, t) * dusk, cityY, H, f.tier >= 1);
      g.globalAlpha = 1;
      const cabins = f.tier === 0 ? 5 : f.tier === 1 ? 3 : 0;
      drawElevators(g, elevators, cabins, still ? 0 : f.t, cityY, cityAlpha * (clock.phase === "deep" ? 0.6 : 1));
    }
    // Starlings cross outside the lobby glass, the band the reader sees between the panels and the shelf.
    const flockP = still ? -1 : director.progress("murmuration", f.t);
    const lobby = f.win.stage;
    if (flockP >= 0 && lobby) drawFlock(g, flock, { p: flockP, t: f.t, x0: -140, x1: W + 140, y: lobby.y + lobby.h * 0.42, count: f.tier === 0 ? 110 : 60, alpha: intro });
    if (weather === "cloud-sea") drawCloudSea(g, sea[0], W, cityY + cityMidTop - 16, H * 0.24, still ? 0 : f.t, cityAlpha * intro);
    const hzBand = cityY + H * 0.2;
    const hw = 256 * Math.max(3.2, W / 300);
    const thick = weather === "haze" ? 1.6 : 1;
    for (const [tile, a] of [
      [haze[0], (1 - phase) * 0.5 * thick],
      [haze[1], phase * 0.45 * thick],
    ] as const) {
      if (!tile || a < 0.02) continue;
      g.globalAlpha = Math.min(1, a);
      for (let x = -((f.t * 1.5) % hw); x < W; x += hw) g.drawImage(tile, x, hzBand, hw + 1, H * 0.22);
    }
    g.globalAlpha = 1;
    if (tether) {
      tetherSpan = { top: ringPoint(ring, tether.u).y - RING_RATE * scrollY, bottom: cityY + tether.crown };
      drawTether(g, {
        tether,
        ring,
        ringDy: -RING_RATE * scrollY,
        cityY,
        liner: still ? -1 : director.progress("liner", f.t),
        glow: warm,
        hidden: covered,
        alpha: intro * cityAlpha,
      });
    }

    const lights: { x: number; y: number; k: number }[] = [];
    const evening = 0.5 + 0.5 * phase;
    const focusSlug = attended;
    for (const c of snap.cards) {
      if (c.kind !== "open") continue;
      const r = { x: c.rect.x, y: c.rect.y - f.scrollY, w: c.rect.w, h: c.rect.h };
      if (r.y > H || r.y + r.h < 0) continue;
      const read = c.finished ? 1 : (c.read ?? 0);
      const k = clamp((read > 0 ? evening * (0.3 + 0.7 * read) * 0.9 : 0) + (c.slug === focusSlug ? (still ? 1 : focusAmt) * 0.85 : 0), 0, 1);
      if (k < 0.03) continue;
      const y = r.y + Math.min(r.h * 0.4, 220);
      lights.push({ x: r.x - 8, y, k }, { x: r.x + r.w + 8, y, k });
    }
    lights.sort((a, b) => b.k - a.k);
    for (const l of lights.slice(0, 6)) {
      const size = 240 * (0.6 + 0.4 * l.k);
      g.globalAlpha = l.k * 0.75;
      g.drawImage(warm, l.x - size / 2, l.y - size / 2, size, size);
    }
    g.globalAlpha = 1;

    const gk = `${Math.round(phase * 128)}:${H}:${Math.round(span / 4)}`;
    if (!glass || gk !== glassKey) {
      glassKey = gk;
      glass = glassGradient(g, stops, span, H, phase);
    }
    const glintK = still ? -1 : (t - glintAt) / GLINT_MS;
    drawFacade(g, {
      facade,
      glass,
      dy: -FACADE_RATE * scrollY,
      H,
      dusk,
      night: phase,
      share,
      pointerY: fine ? f.pointer.y : null,
      glintY: glintK >= 0 && glintK <= 1 ? lerp(-0.3 * H, 1.3 * H, glintK) : null,
      glint,
      shine,
      W,
    });

    const closed = still ? louvre.to : louvreAt(louvre, t);
    drawLouvres(g, W, H, closed);
  };

  /* ------------------------------------------------------------ windows */

  const local = (f: HubFrame, name: "stage" | "mid" | "ground") => {
    const r = f.win[name];
    const doc = snap.windows[name];
    return r && doc.w > 0 ? { r, doc } : null;
  };

  const drawStageWindow = (g: CanvasRenderingContext2D, f: HubFrame, still: boolean, dusk: number) => {
    const at = local(f, "stage");
    if (!at) return;
    const { r, doc } = at;
    const hit = snap.windows.stageHit;
    const phone = snap.mode === "phone";
    const vaneH = clamp(hit.h * 0.54, 34, 120);
    const focus = focusIndex();
    let m = mobile;
    if (still) {
      const base = focus >= 0 ? frontAngle(0.3, focus) : 0.3;
      m = {
        theta: base + stillTurns * VANE_STEP,
        omega: 0,
        vanes: mobile.vanes.map((_, i) => ({ psi: i === focus ? 0 : restPsi(i, 0), psiV: 0, sway: 0, swayV: 0, spin: -1 })),
      };
    }
    drawStage(g, {
      w: r.w,
      h: r.h,
      shellL: snap.shell.x - r.x,
      shellR: snap.shell.x + snap.shell.w - r.x,
      cx: hit.x + hit.w / 2 - r.x,
      top: hit.y - doc.y,
      radius: Math.min(hit.w * 0.44, vaneH * 1.8),
      vaneW: vaneH * 0.42,
      vaneH,
      mobile: m,
      vanes,
      focus,
      focusAmt: still ? (focus >= 0 ? 1 : 0) : focusAmt,
      dusk,
      phone,
      glow: warm,
    });
  };

  const drawMidWindow = (g: CanvasRenderingContext2D, f: HubFrame, still: boolean, phase: number) => {
    const at = local(f, "mid");
    if (!at) return;
    const { r, doc } = at;
    const hit = snap.windows.midHit;
    const pos = still ? { u: capsule.at, moving: false } : capsulePos;
    drawMid(g, {
      h: r.h,
      x0: hit.x - r.x,
      x1: hit.x + hit.w - r.x,
      y: hit.y - doc.y + hit.h / 2,
      tube: clamp(hit.h * 0.38, 12, 34),
      capsule: pos.u,
      moving: pos.moving,
      upcoming,
      glow: gold,
      night: phase,
      t: still ? 0 : f.t,
    });
  };

  const drawGroundWindow = (g: CanvasRenderingContext2D, f: HubFrame, still: boolean, phase: number) => {
    const at = local(f, "ground");
    if (!at) return;
    const { r, doc } = at;
    const edge = r.h * 0.32;
    const shellL = snap.shell.x - r.x;
    const pw = Math.round(snap.shell.w * 0.88);
    const top = edge + (r.h - edge) * 0.1;
    // The pool ends at least 16 px above any text or control in the ground window (footer link, footer bar).
    // Those rows are holes; the footer box itself holds this window, so it is not one.
    let floor = r.h;
    for (const q of snap.holes) {
      if (q.h > 0 && q.y + q.h > doc.y && q.y < doc.y + doc.h) floor = Math.min(floor, q.y - doc.y - 16);
    }
    const ph = Math.round(Math.min((r.h - edge) * 0.24, floor - top));
    const poolRect = { x: shellL + snap.shell.w * 0.06, y: top, w: pw, h: ph >= 12 ? ph : 0 };
    const reflect = phase;
    const key = `${pw}x${ph}:${Math.round(reflect * 20)}:${Math.round(share * 10)}:${towers.length}`;
    if (pw > 0 && poolRect.h > 0 && key !== poolKey) {
      poolKey = key;
      if (!pool || pool.canvas.width !== pw || pool.canvas.height !== poolRect.h) {
        if (pool) surfaces.release(pool);
        pool = create(pw, poolRect.h);
      }
      paintPool(pool, skyStops(reflect), towers, cityTop + H * 0.06, poolRect.x + r.x, share, duskVis(reflect), createRng(ctx.seed ^ 0x9001));
    }
    drawGround(g, { w: r.w, h: r.h, edge, pool: poolRect, src: pool?.canvas ?? null, ripple: still || f.tier >= 1 ? 0 : 1.6, t: f.t });
    drawPlaza(g, {
      w: r.w,
      y: Math.round(top - 3),
      shellL,
      shellR: shellL + snap.shell.w,
      walkers: still ? [] : walkers,
      glow: warm,
      lamps: clock.phase === "predawn" ? 0.7 : 1,
      pool: poolRect,
      t: still ? 0 : f.t,
    });
  };

  const drawWindows = (f: HubFrame, g: HubContexts, still: boolean, phase: number) => {
    const dusk = duskVis(phase);
    if (g.stage) drawStageWindow(g.stage, f, still, dusk);
    if (g.mid) {
      drawMidWindow(g.mid, f, still, phase);
      midDirty = false;
    }
    if (g.ground) drawGroundWindow(g.ground, f, still, phase);
  };

  /* ------------------------------------------------------------ mechanics */

  const glintNow = (t: number) => {
    glintAt = t;
    if (t - glintBeatAt >= GLINT_BEAT_MS) {
      glintBeatAt = t;
      out.beat(null, "glint");
    }
  };

  let lastStill = false;

  const stage = (action: StageAction) => {
    if (lastStill) stillTurns += action === "left" ? -1 : 1;
    else impulse(mobile, action, rng);
  };

  const midTap = () => {
    const t = now();
    if (lastStill) {
      capsule.at = capsule.at === 0 ? 1 : 0;
      return;
    }
    if (callCapsule(capsule, t)) midDirty = true;
    glintNow(t);
  };

  /* ------------------------------------------------------------ hooks */

  return {
    modalSettleMs: LOUVRE_SETTLE_MS,

    resize(f) {
      W = f.width;
      H = f.height;
      if (f.page !== snap) compose(f.page);
      sizeSky();
      buildCity();
    },

    layout(f) {
      const before = share;
      compose(f.page);
      if (share !== before && windows.length) scheduler.update(now(), litTarget(windows.length, share, duskVis(skyPhase(p))));
    },

    render(f, g) {
      lastStill = false;
      const t = now();
      const frozen = f.tier === 2 && Math.abs(f.scrollVel) > 40;
      p = stepDaylight(spring, f.scrollY, range, frozen ? 0 : f.dt);
      if (f.t - clockAt > 30) {
        clockAt = f.t;
        clock = ctx.world.clock();
      }
      const sky = skyPhase(p);
      const root = `${Math.round((1 - sky) * 64)}:${sunAngle(sky)}`;
      if (root !== lastRoot) {
        lastRoot = root;
        out.root({ "w-sky": 1 - sky, "w-sun": sunAngle(sky) });
      }
      const hz = horizonY(f.scrollY, false);
      ensureSky(false, sky, hz);
      const focus = focusIndex();
      focusAmt = clamp(focusAmt + (attended ? f.dt / 0.5 : -f.dt / 0.6), 0, 1);
      stepMobile(mobile, f.dt, f.t, focus);
      if (windows.length) scheduler.update(t, litTarget(windows.length, share, duskVis(sky)));
      const wasMoving = capsulePos.moving;
      capsulePos = capsuleAt(capsule, t, rng);
      if (wasMoving && !capsulePos.moving) midDirty = true;
      // The world's own life: events start only where the reader can see them.
      lastT = f.t;
      lastEnv = { visible: (name) => f.win[name] !== null, phase: clock.phase, weather, tier: f.tier };
      director.step(f.t, f.dt, lastEnv);
      const liner = director.progress("liner", f.t);
      if (linerWas >= 0 && linerWas < LINER_DESCENT && liner >= LINER_DESCENT && tether) glintNow(t);
      linerWas = liner;
      stepElevators(elevators, f.t, lifeRng);
      const groundAt = f.win.ground;
      if (groundAt) stepWalkers(walkers, f.dt, snap.shell.x - groundAt.x - 30, snap.shell.x - groundAt.x + snap.shell.w + 30, clock.phase === "deep", lifeRng);
      drawSky(g.live, f, sky, false, t);
      drawWindows(f, g, false, sky);
      if (attended !== glowSlug) {
        if (glowSlug) out.card(glowSlug, { "w-glow": 0 });
        glowSlug = attended;
        glowAt = -Infinity;
      }
      if (glowSlug && t - glowAt > 400) {
        glowAt = t;
        out.card(glowSlug, { "w-glow": 1 });
      }
    },

    still(f, g) {
      const t = now();
      const cardVars: Record<string, { "w-glow": number }> = {};
      for (const c of snap.cards) cardVars[c.slug] = { "w-glow": c.slug === attended ? 1 : 0 };
      glowSlug = attended;
      lastRoot = "";
      lastStill = motionStill();
      if (!lastStill) {
        // A held frame with motion on (switch snapshot, mount under a dialog): the live composition at time held.
        spring.x = daylightTarget(f.scrollY, range);
        spring.v = 0;
        p = spring.x;
        const sky = skyPhase(p);
        const hz = horizonY(f.scrollY, false);
        ensureSky(false, sky, hz);
        drawSky(g.live, f, sky, false, t);
        drawWindows(f, g, false, sky);
        out.still({ "w-sky": 1 - sky, "w-sun": sunAngle(sky) }, cardVars);
        return;
      }
      ensureSky(true, STILL_P, horizonY(0, true));
      if (windows.length) scheduler.compose(litTarget(windows.length, share, 1));
      drawSky(g.live, f, STILL_P, true, t);
      drawWindows(f, g, true, STILL_P);
      out.still({ "w-sky": 1 - STILL_P, "w-sun": sunAngle(STILL_P) }, cardVars);
    },

    onPointer(ptr) {
      if (!ptr.tap) return;
      if (ptr.zone === "open" || ptr.zone === "ground") {
        if (lastStill) return;
        glintNow(now());
        // A tap on the tether calls the liner down from the ring.
        if (tether && lastEnv && Math.abs(ptr.x - tether.x) < 18 && ptr.y > tetherSpan.top && ptr.y < tetherSpan.bottom) {
          director.trigger("liner", lastT, lastEnv);
        }
      } else if (ptr.zone === "stage") stage("tap");
      else if (ptr.zone === "mid") midTap();
    },

    onEvent(event) {
      switch (event.name) {
        case "hub:stage":
          if (event.detail.window === "stage") stage(event.detail.action);
          else if (event.detail.action === "tap") midTap();
          break;
        case "hub:attention":
          attended = event.detail.slug;
          break;
        case "hub:pick":
          held = event.detail.slug;
          break;
        case "hub:press": {
          const i = cards().findIndex((c) => c.slug === event.detail.slug);
          const v = mobile.vanes[i];
          if (v && !lastStill) v.spin = 0;
          break;
        }
        case "hub:modal":
          if (event.detail.kind !== "picker") setLouvre(louvre, event.detail.open ? 1 : 0, now());
          break;
        default:
          break;
      }
    },

    intro() {
      introAt = now();
      louvre.from = 1;
      louvre.to = 0;
      louvre.at = introAt + 250;
    },

    windowHz(name, tier) {
      if (name === "stage") return tier === 0 ? Number.POSITIVE_INFINITY : tier === 1 ? 30 : 15;
      // The crane lights blink slowly, so an idle bridge needs only a few frames a second.
      if (name === "mid") return capsulePos.moving || midDirty ? (tier === 2 ? 30 : Number.POSITIVE_INFINITY) : tier === 0 ? 4 : 0;
      return tier === 0 ? 30 : 0;
    },

    dispose() {
      // The sky plane is the page's canvas, not a surface: free its backing store as well.
      skyCanvas.width = 0;
      skyCanvas.height = 0;
      towers = [];
      windows = [];
      elevators = [];
      tether = null;
      sea.length = 0;
      vanes = [];
      cityEarly = null;
      cityNight = null;
      pool = null;
      glass = null;
    },
  };
}
