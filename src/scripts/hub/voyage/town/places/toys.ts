// The window of the toy shop, seen from inside: the toys, the glass, and the street that stops to look in. A child comes every
// evening before supper. At night the shop is dark, and at two the train makes one round for nobody.

import type { PlaceModule, Stage } from "../types";

const STREET = 1;
const AIR = 2;
const GLASS = 3;
const SHOP = 4;
const ISLE = 5;
const NEAR = 6;

const FROST = 0;
const WALLS = 1;
const SNOW = 2;

/** The shopkeeper is behind the counter between these hours. */
const OPENS = 8.5;
const CLOSES = 21.1;

// ---- the railway: a long front straight, a rear one farther away, and two bends nobody sees
const FRONT = { y: 246, from: 118, length: 316 };
const REAR = { y: 222, from: 432, scale: 0.72, length: 312 / 0.72 };
const BEND = 44;
const LAP = FRONT.length + BEND + REAR.length + BEND;
/** Where the engine waits, as a way along the line. */
const HOME = 184;
/** One turn of the key: seconds until the next, seconds it runs, rounds it makes. */
const WOUND_S = 132;
const RUN_S = 118;
const RUN_FROM_S = 6;
const ROUNDS = 3;
const NIGHT_ROUND = { hour: 2.02, seconds: 66 };
const CARS = ["car-a", "car-b", "car-c"] as const;

const TOP = { x: 262, y: 240 };
const TOP_FROM_S = 62;
const JACK = { x: 318, y: 242 };
const KID = { x: 292, y: 124, wide: 78 };

interface Art {
  halos: [number, number][];
  mast: [number, number];
  props: Record<string, [x: number, y: number, w: number, h: number]>;
  /** How far the wide shop pictures move to show the shop in the dark. */
  night: number;
}

const ease = (x: number): number => {
  const f = Math.min(1, Math.max(0, x));
  return f * f * (3 - 2 * f);
};

/** Way covered `t` seconds after the start of a run that sets off and stops gently. */
function run(t: number, seconds: number, way: number): number {
  const soft = 6;
  const pace = way / (seconds - soft);
  if (t <= 0) return 0;
  if (t >= seconds) return way;
  if (t < soft) return (pace * t * t) / (2 * soft);
  if (t < seconds - soft) return pace * (t - soft / 2);
  return way - (pace * (seconds - t) ** 2) / (2 * soft);
}

/** One carriage at `way` along the line. Returns its middle while it is in sight, below zero on the rear straight. */
function carriage(s: Stage, name: string, way: number, wide: number, high: number, dark: boolean): number | null {
  const night = dark ? "-n" : "";
  const u = ((way % LAP) + LAP) % LAP;
  if (u < FRONT.length) {
    s.prop(ISLE, name + night, Math.round(FRONT.from + u - wide / 2), FRONT.y - high);
    return FRONT.from + u;
  }
  const back = u - FRONT.length - BEND;
  if (back <= 0 || back >= REAR.length) return null;
  const x = REAR.from - back * REAR.scale;
  s.prop(SHOP, `${name}-s${night}`, Math.round(x - wide * 0.36), REAR.y - Math.round(high * 0.7), true);
  return -x;
}

/** The shopkeeper's arm reaches a point, busies itself there and goes away again. */
function hand(s: Stage, since: number, x: number, y: number): void {
  if (since < 0 || since > 8) return;
  const away = 1 - ease(since / 2.6) + ease((since - 5) / 2.6);
  const busy = since > 2.6 && since < 5;
  s.prop(NEAR, busy && Math.floor(since * 3) % 2 ? "arm1" : "arm0", Math.round(x - 3 + away * 150), Math.round(y - 8 + away * 122));
}

/** What is moving on the steps now; the child's eyes follow it. */
function toys(s: Stage, dark: boolean): { x: number; surprise: boolean } {
  const night = dark ? "-n" : "";
  const { f, n } = s.beat(WOUND_S, 1);
  const since = f * WOUND_S;
  const began = s.m.hour - since / 3600;
  const open = began > OPENS && began + WOUND_S / 3600 < CLOSES;

  const atNight = (s.m.hour - NIGHT_ROUND.hour) * 3600;
  const alone = atNight > 0 && atNight < NIGHT_ROUND.seconds;
  const way = HOME + (alone ? run(atNight, NIGHT_ROUND.seconds, LAP) : open ? run(since - RUN_FROM_S, RUN_S, LAP * ROUNDS) : 0);
  // The tin top: set off by hand, it spins, tires, sways and lies down.
  const { props } = s.data as unknown as Art;
  const put = (name: string) => s.prop(ISLE, name, TOP.x - Math.round(props[name][2] / 2), TOP.y - props[name][3]);
  const spun = since - TOP_FROM_S;
  const turn = Math.floor(s.t * 10) % 4;
  if (open && spun > 4 && spun < 48) put(`top${turn}`);
  else if (open && spun >= 48 && spun < 54) put(Math.floor(s.t * 3) % 2 ? "topl" : "topr");
  else if (open && spun > 2.6 && spun <= 4) put("top0");
  else put(`topd${night}`);

  // Jack sits in his box until he does not.
  const { f: wait, r } = s.beat(34, 5);
  const up = !dark && r < 0.6 && wait < 0.4;
  if (up) {
    const jump = Math.max(0, 1 - wait * 34) * 7 * Math.cos(wait * 34 * 9);
    const high = Math.round(26 + jump);
    const lean = Math.round(Math.sin(s.t * 1.7) * 1.4);
    for (let k = 0; k * 4 < high - 10; k++) s.prop(ISLE, "spring", JACK.x + 11 + Math.round((lean * k) / 5), JACK.y - 26 - k * 4);
    s.prop(ISLE, "jack", JACK.x + 8 + lean, JACK.y - 22 - high);
    s.prop(ISLE, "open", JACK.x + 23, JACK.y - 45);
  } else s.prop(ISLE, `shut${night}`, JACK.x, JACK.y - 24);
  s.prop(ISLE, `box${night}`, JACK.x, JACK.y - 22);

  // The front straight runs before all of them.
  const engine = carriage(s, "loco", way, 26, 16, dark);
  CARS.forEach((name, k) => carriage(s, name, way - 23 - k * 19, 18, 12, dark));
  if (alone && engine !== null) {
    // Only its own small lamp is lit.
    const [x, y, plane] = engine > 0 ? [engine + 13, FRONT.y - 10, ISLE] : [-engine - 10, REAR.y - 7, SHOP];
    s.box(plane, x, y, 2, 2, "cream");
    s.halo(plane, { x: x + (engine > 0 ? 5 : -4), y: y + 3, r: engine > 0 ? 24 : 17, strength: 0.5, tint: [1, 0.78, 0.42] });
  }

  if (open) {
    hand(s, since, 296, 230);
    hand(s, spun, TOP.x, TOP.y - 30);
  }
  const handled = open && (since < 8 || (spun > 0 && spun < 8));
  if (up && wait < 0.2) return { x: JACK.x + 14, surprise: true };
  return { x: engine === null ? (n % 2 ? 214 : TOP.x) : Math.abs(engine), surprise: handled };
}

/** Breath on the cold glass: it spreads and fades. */
function breath(s: Stage, x: number, y: number, seed: number, seconds: number, most: 1 | 2): void {
  const { f } = s.beat(seconds, seed);
  if (f > 0.86) return;
  const size = Math.min(most, f < 0.12 ? 0 : f < 0.26 ? 1 : 2);
  s.prop(GLASS, `fog${size}${f < 0.5 ? 0 : 1}`, x - [5, 9, 13][size], y - [3, 5, 7][size]);
}

/** The child with its nose and mittens on the glass; it looks at whatever moves. */
function child(s: Stage, from: number, to: number, watched: { x: number; surprise: boolean }): void {
  const seconds = Math.min((s.m.hour - from) * 3600, (to - s.m.hour) * 3600);
  const near = ease(seconds / 9);
  const y = Math.round(KID.y + (1 - near) * 82 + (s.beat(6.3, 21).r < 0.4 ? Math.sin(s.t * 3) * 0.6 : 0));
  const left = KID.x - KID.wide / 2;
  const { r, f } = s.beat(9, 22);
  s.prop(GLASS, watched.surprise || (r < 0.25 && f < 0.5) ? "kid1" : "kid0", left, y);
  const blink = s.beat(3.9, 23).f < 0.045;
  const dx = Math.max(-1, Math.min(2, Math.round((watched.x - KID.x) / 42)));
  for (const eye of [-8, 8]) {
    if (blink) {
      s.box(GLASS, KID.x + eye - 3, y + 40, 6, 7, "peach");
      s.box(GLASS, KID.x + eye - 3, y + 44, 6, 1, "plum");
    } else {
      s.box(GLASS, KID.x + eye - 1 + dx - 1, y + 42, 3, 5, "ink");
      s.box(GLASS, KID.x + eye - 2 + dx, y + 43, 1, 1, "white");
    }
  }
  const tap = s.beat(11, 24);
  const lift = tap.r < 0.5 && tap.f < 0.12 ? Math.round(Math.sin(tap.f * 80) + 1) : 0;
  s.prop(GLASS, "mitten", left + 2, y + 47 - lift);
  s.prop(GLASS, "mitten", left + KID.wide - 18, y + 48, true);
  if (near === 1) breath(s, KID.x + 17, y + 59, 25, 4.6, 1);
}

/** Now and then a grown-up stops, bends towards the glass, and goes on. */
function lookers(s: Stage, kid: boolean): void {
  const { r, f, n } = s.beat(64, 31);
  if (r < s.crowd * 1.1 && f < 0.62) {
    const x = Math.round(kid ? 356 : 334) - 42;
    const comes = 1 - ease(f / 0.09);
    const goes = ease((f - 0.52) / 0.1);
    const walking = comes > 0.02 || goes > 0.02;
    s.prop(GLASS, `guest${(((n * 7) % 3) + 3) % 3 + 1}`, x + Math.round(comes * 190 - goes * 330), 101 + (walking ? Math.floor(s.t * 3) % 2 : 0));
    if (!walking) breath(s, x + 57, 158, 32, 5.5, 1);
  }
  const dog = s.beat(83, 33);
  if (dog.r < s.crowd * 0.9 && dog.f < 0.24) {
    const y = 157 + Math.round(46 * (1 - ease(dog.f / 0.02) + ease((dog.f - 0.22) / 0.02)));
    s.prop(GLASS, dog.f > 0.05 && Math.floor(s.t * 1.2) % 3 ? "dog1" : "dog0", 218, y);
    if (dog.f > 0.04 && dog.f < 0.2) breath(s, 243, 188, 34, 2.6, 1);
  }
}

/** The lamplighter: first the lamp before the window, then the three across the street. */
const ROUND: readonly (readonly [from: number, to: number, x0: number, x1: number, near: boolean])[] = [
  [-0.24, 0, 60, 338, true], [0, 0.08, 338, 338, true], [0.08, 0.24, 338, 520, true],
  [0.8, 1, 0, 72, false], [1, 1.1, 72, 72, false], [1.65, 2, 72, 256, false], [2, 2.1, 256, 256, false], [2.88, 3, 256, 324, false], [3, 3.1, 324, 324, false], [3.1, 3.5, 324, 520, false],
];

function lamplighter(s: Stage): void {
  const n = s.lampRound();
  if (n === null) return;
  const leg = ROUND.find(([from, to]) => n >= from && n < to) ?? [...ROUND].reverse().find(([, to]) => n >= to && n < 3.1);
  if (!leg || (n > 0.24 && n < 0.8)) return;
  const [from, to, x0, x1, near] = leg;
  const x = x0 + (x1 - x0) * Math.min(1, (n - from) / (to - from));
  s.figure(near ? GLASS : AIR, "lamplighter", x0 === x1 ? "light" : n < to ? "walk" : "stand", x, near ? 201 : 177, { size: near ? "m" : "s" });
}

export const place: PlaceModule = {
  planes: [{ depth: 0.35, picture: "street" }, { depth: 0.5 }, { depth: 0.75, picture: "lamp" }, { depth: 1, picture: "shop" }, { depth: 1, picture: "isle" }, { depth: 1.04, picture: "front" }],
  sky: { top: 56, horizon: 150, path: [130, 430, 88], clouds: 120 },
  live(s) {
    const art = s.data as unknown as Art;
    const late = s.dark > 0.55;
    s.local(WALLS, late);
    s.local(SNOW, s.dark > 0.75);
    s.local(FROST, s.m.hour > 22 || s.m.hour < 9.2);
    // Lamps out: the wide pictures show their dark half.
    const dark = !s.lit(202) && s.dark > 0.2;
    for (const plane of [SHOP, ISLE, NEAR]) s.scroll(plane, dark ? art.night : 0);

    s.fireworks(0, { left: 130, right: 440, top: 76, ground: 150 });
    s.snow(STREET, { share: 0.7, big: 0, top: 60, bottom: 190 });
    s.stroll(AIR, { y: 177, from: 20, to: 540, who: ["p1", "p2", "p3", "p4"], every: 11, seed: 41 });
    lamplighter(s);
    s.snow(AIR, { share: 0.8, top: 60, bottom: 200 });
    s.stroll(GLASS, { y: 201, from: 60, to: 500, who: ["p1", "p2", "p3", "p4"], size: "m", every: 26, seed: 42 });

    const watched = toys(s, dark);
    const kid = s.here("kid");
    lookers(s, kid !== null);
    if (kid) child(s, kid.from, kid.to, watched);
    else if (s.m.hour > 17.8 && s.m.hour < 17.86) s.prop(GLASS, "fog21", KID.x - 9, KID.y + 54);
    s.snow(GLASS, { share: 0.5, big: 0.5, left: 90, right: 470, top: 60, bottom: 204 });

    // The paper star turns on its thread.
    const angle = s.t * 0.35 + Math.sin(s.t * 0.21) * 1.5;
    const width = Math.abs(Math.cos(angle));
    s.box(SHOP, 276, 64, 1, 48, "slate");
    s.prop(SHOP, `star${width > 0.86 ? 0 : width > 0.5 ? 1 : 2}${dark ? "-n" : ""}`, 263, 104, Math.sin(angle * 2) < 0);

    art.halos.forEach(([x, y], n) => s.lit(221 + n) && n > 0 && s.halo(STREET, { x, y, r: 11, strength: 0.24, tint: [1, 0.85, 0.55] }));
    if (s.lit(220)) s.halo(GLASS, { x: art.mast[0], y: art.mast[1], r: 26, strength: 0.3, tint: [1, 0.84, 0.52] });
    if (s.lit(202) && late) s.halo(SHOP, { x: 282, y: 236, r: 120, strength: 0.13, tint: [1, 0.76, 0.42] });
  },
};
