// The harbour. Nobody lives here: a lighthouse at the end of its pier, boats asleep at the jetty, gulls. Once before dawn a boat
// goes out, once at dusk it comes home.

import { isFireworks } from "../town-core";
import type { PlaceModule, Stage } from "../types";

const FAR = 1;
const OPEN = 2;
const TOWER = 3;
const JETTY = 4;
const QUAY = 5;
const CLOSE = 6;

/** First row of the water; it is the horizon as well. */
const LINE = 153;
const LAMP = { x: 352, y: 117 };
/** Seconds for one turn of the lamp. */
const TURN_S = 12;
/** Length of a beam seen from the side, and how far it reaches compared with our distance from the tower. */
const BEAM = 250;
const REACH = 0.93;

type Row = [name: string, x: number, y: number, w: number];
interface Art {
  towers: { day: Row[]; night: Row[] };
  mirrors: Record<string, Row[]>;
  sizes: Record<string, [w: number, h: number]>;
  jetty: Row[];
  bulbs: [x: number, up: number][];
  lamps: [x: number, y: number, foot: number][];
  posts: [number, number][];
  quays: [number, number][];
}

/** A reflection, row by row, swaying as the engine's own water does. */
function mirror(s: Stage, plane: number, rows: readonly Row[], x: number, y: number, first: number, flip = 0): void {
  for (const [name, dx, dy, w] of rows) {
    const at = y + dy;
    const sway = Math.round(Math.sin(at * 1.7 + s.t * 0.9) * (1 + (at - first) * 0.05));
    s.prop(plane, name, x + (flip ? flip - dx - w : dx) + sway, at, flip > 0);
  }
}

/** Two long beams that turn with the lamp: long from the side, short when they point away, a flash when they point at us. */
function beams(s: Stage): void {
  const turn = (s.t / TURN_S) * Math.PI * 2;
  let flash = 0;
  for (const angle of [turn, turn + Math.PI]) {
    const near = Math.sin(angle);
    const size = 1 / (1 - REACH * near);
    const x = BEAM * REACH * Math.cos(angle) * size;
    const y = -(LINE - LAMP.y) * (size - 1);
    const length = Math.min(330, Math.hypot(x, y));
    // Seen from straight ahead there is no beam, only the flash.
    if (near < 0.985) s.ray(near > 0 ? JETTY : OPEN, LAMP.x, LAMP.y, { angle: Math.atan2(y, x), length, from: 4, to: Math.min(40, 4 + 9 * size * (length / Math.max(1, Math.hypot(x, y)))), paint: "cream", thin: true });
    flash = Math.max(flash, near ** 24);
  }
  s.halo(TOWER, { x: LAMP.x, y: LAMP.y, r: 17 + 12 * flash, strength: 0.34 + 0.4 * flash, tint: [1, 0.88, 0.6] });
  // The flash runs down the water towards us.
  if (flash > 0.05) for (let k = 0; k < 10; k++) s.box(TOWER, LAMP.x - 9 + Math.round(Math.sin(k * 2.3 + s.t) * (3 + k * 0.6)) - 5 * flash, 212 + k * 5, 10 * flash + (k % 3) * 3, 1, k % 3 ? "cream" : "amber");
  if (flash > 0.1) s.halo(TOWER, { x: LAMP.x, y: LAMP.y, r: 90, strength: 0.42 * flash, tint: [1, 0.85, 0.6] });
}

/** A boat lying on row y, its lights and its reflection. Returns the row of its deck. */
function boat(s: Stage, plane: number, art: Art, name: string, x: number, y: number, flip = false): void {
  const [w, h] = art.sizes[name];
  mirror(s, plane, art.mirrors[name], x, y, y, flip ? w : 0);
  s.prop(plane, `boat-${name}`, x, y - h, flip);
}

const BULBS = ["amber", "red", "aqua", "cream"] as const;

/** The small lights on the stays of a boat that stays in. */
function bulbs(s: Stage, art: Art, name: string, x: number, y: number, seed: number, flip = false): void {
  const w = art.sizes[name][0];
  const q = w / art.sizes.home[0];
  art.bulbs.forEach(([bx, by], n) => {
    const [dx, up] = [Math.round(flip ? w - 1 - bx * q : bx * q), Math.round(by * q)];
    const on = s.lit(240 + ((n + seed) % 8));
    s.box(JETTY, x + dx, y - up, 1, 2, on ? BULBS[n % 4] : "slate");
    if (on && n % 2 === 0) s.box(JETTY, x + dx + Math.round(Math.sin(s.t * 0.9 + n) * 2), y + 4 + up * 0.5, 2, 1, BULBS[n % 4]);
  });
}

/** The way of the fisher's boat out of the harbour: share of the way, column, row of the water, size of the boat. */
const WAY: readonly (readonly [at: number, x: number, y: number, name: string])[] = [
  [0, 180, 230, "home"], [0.3, 236, 215, "home"], [0.31, 242, 213, "home1"], [0.48, 276, 197, "home1"], [0.49, 284, 195, "home2"],
  [0.66, 322, 180, "home2"], [0.67, 330, 178, "home3"], [0.84, 392, 169, "home3"], [0.85, 398, 168, "home4"], [1, 470, 159, "home4"],
];
const BERTH = WAY[0];
const CLEAR = 0.31;
/** Seconds he needs along the jetty, to make ready, and to land the catch. */
const WALK_S = 14;
const CAST_OFF_S = 130;
const UNLOAD_S = 420;

/** It lies with its bow to the shed, so it backs out of its berth and turns once it is clear. */
function under(s: Stage, art: Art, way: number, homeward: boolean, aboard: boolean): void {
  const flip = homeward || way < CLEAR;
  let n = 0;
  while (n < WAY.length - 2 && WAY[n + 1][0] <= way) n++;
  const [a, b] = [WAY[n], WAY[n + 1]];
  const f = Math.min(1, (way - a[0]) / (b[0] - a[0]));
  const x = Math.round(a[1] + (b[1] - a[1]) * f);
  const y = Math.round(a[2] + (b[2] - a[2]) * f);
  const name = a[3];
  const plane = way < CLEAR ? JETTY : OPEN;
  const [w] = art.sizes[name];
  const q = w / art.sizes.home[0];
  const nose = (dx: number) => x + (flip ? w - dx * q : dx * q);
  // The water it leaves behind opens slowly.
  if (homeward || way > CLEAR) for (let k = 1; k < 7; k++) s.box(plane, nose(4 - k * 7) - 3 * q, y + (k % 2) + k * 0.4 * q, 7 * q, 1, k < 3 ? "mist" : "haze", k > 4);
  boat(s, plane, art, name, x, y, flip);
  if (aboard && q > 0.9) s.figure(plane, "fisher", way > 0 ? "stand" : "haul", nose(55), y - 13 * q, { flip, size: "s" });
  else if (aboard && q > 0.45) {
    // Farther out he is a yellow coat under a yellow hat.
    const [fx, feet, tall] = [Math.round(nose(55)), Math.round(y - 13 * q), Math.round(17 * q)];
    s.box(plane, fx - 1, feet - 2, 2, 2, "deep");
    s.box(plane, fx - 1, feet - tall, q > 0.6 ? 3 : 2, tall - 2, "amber");
    s.box(plane, fx, feet - tall + 1, 1, 1, "peach");
  }
  s.box(plane, nose(27) - 1, y - 38 * q, Math.max(1, 2 * q), Math.max(1, 3 * q), "cream");
  if (q > 0.45) s.box(plane, nose(flip ? 27 : 22), y - 27 * q, 6 * q, 5 * q, "amber");
  for (let k = 0; k < 6 * q + 1; k++) s.box(plane, nose(27) + Math.sin(s.t * 1.1 + k * 2) * 3 * q, y + 3 + k * 4 * q, Math.max(2, 5 * q), 1, k % 2 ? "amber" : "cream");
  s.halo(plane, { x: nose(27), y: y - 36 * q, r: 5 + 13 * q, strength: 0.38, tint: [1, 0.8, 0.45] });
  if (!homeward) return;
  // Gulls come home with it.
  for (let k = 0; k < 6; k++) {
    const a = s.t * (0.32 + k * 0.03) + k * 1.9;
    s.figure(plane, "gull", "fly", x + w + (6 + k * 5 + Math.cos(a) * 13) * q, y - (44 + (k % 3) * 11 + Math.sin(a * 1.3) * 9) * q, { flip: Math.sin(a) > -0.2, shift: k * 0.7, size: "s" });
  }
}

/** Gulls that sit, look about, take a turn over the water and come back to the same post. */
function gulls(s: Stage, art: Art): void {
  const awake = s.dark < 0.55 ? 1 : 0;
  if (!awake) return;
  const perches = [
    { at: art.quays[0], plane: QUAY, size: "m" }, { at: art.quays[2], plane: QUAY, size: "m" }, { at: [102, 163], plane: QUAY, size: "m" },
    { at: art.posts[1], plane: TOWER, size: "s" }, { at: art.posts[2], plane: TOWER, size: "s" }, { at: [198, 200], plane: JETTY, size: "s" },
  ] as const;
  perches.forEach(({ at, plane, size }, n) => {
    const { f, r } = s.beat(46 + n * 7, 20 + n);
    // The post at the berth is taken while the boat is in.
    if (r > 0.86 || (plane === JETTY && s.m.hour > 16.8)) return;
    const big = size === "m" ? 1 : 0.6;
    const away = Math.min(1, f / 0.42);
    if (r > 0.5 || f > 0.42) {
      s.figure(plane, "gull", "stand", at[0], at[1] + 1, { size, flip: s.beat(19, 60 + n).r < 0.5, shift: n * 3 });
      return;
    }
    // One round: out over the water, up, and back down on the post.
    const a = away * Math.PI * 2;
    const lift = Math.sin(away * Math.PI);
    s.figure(plane, "gull", "fly", at[0] + Math.sin(a) * 62 * big, at[1] - lift * (34 + 14 * r) * big, { size, flip: Math.cos(a) < 0, shift: n, fps: Math.abs(Math.cos(a)) > 0.86 ? 7 : 3 });
  });
  for (let n = 0; n < 3; n++) {
    const a = s.t * (0.11 + n * 0.017) + n * 2.2;
    s.figure(OPEN, "gull", "fly", 340 + n * 14 + Math.cos(a) * (46 + n * 12), 134 + n * 6 + Math.sin(a) * 9, { flip: Math.sin(a) > 0, shift: n, size: "s", fps: 3, shade: 1 });
  }
}

export const place: PlaceModule = {
  planes: [{ depth: 0.36, picture: "far" }, { depth: 0.5 }, { depth: 0.7, picture: "tower" }, { depth: 0.95, picture: "jetty" }, { depth: 1.25, picture: "near" }, { depth: 1.8 }],
  sky: { top: 62, horizon: 150, path: [116, 436, 82], clouds: 96 },
  live(s) {
    const art = s.data as unknown as Art;
    const { hour } = s.m;
    s.local(0, hour > 7 && hour < 17.5 && s.weather.snow < 0.5);
    s.local(3, hour > 6.7 && hour < 9);
    s.local(4, hour > 15.4 && hour < 17.6);

    // A ship on its way past, a quarter of an hour from shore to shore.
    const ship = s.beat(900, 7);
    if (ship.r < 0.8) {
      const x = Math.round(ship.n % 2 ? 80 + ship.f * 420 : 470 - ship.f * 420);
      s.prop(FAR, "ship", x, LINE - 10, ship.n % 2 === 0, s.dark > 0.5 ? 1 : 0);
      if (s.dark > 0.3) {
        const flip = ship.n % 2 === 0;
        for (let k = 0; k < 6; k++) s.box(FAR, x + (flip ? 27 - k * 4 : 3 + k * 4), LINE - 3, 1, 1, "amber");
        s.box(FAR, x + 8, LINE - 6, 7, 1, "cream");
        s.box(FAR, x + (flip ? 7 : 23), LINE - 11, 1, 1, s.beat(4, 3).f < 0.6 ? "red" : "plum");
      }
    }
    s.water(FAR, LINE, { gap: 1 });
    s.fireworks(FAR, { left: 170, right: 440, top: 84, ground: 148 });

    // Ice on its way out with the tide.
    for (let n = 0; n < 8; n++) {
      const row = [161, 168, 177, 189, 201, 218, 232, 246][n];
      const x = 40 + ((n * 173 + s.t * (0.12 + (row - LINE) * 0.007)) % 480);
      s.prop(OPEN, row < 172 ? "floe3" : row < 195 ? "floe2" : n % 2 ? "floe1" : "floe0", Math.round(x), row, n % 3 === 0);
    }
    s.snow(OPEN, { bottom: 250 });
    if (s.lit(206) && s.dark > 0.15) beams(s);
    mirror(s, TOWER, s.lit(206) ? art.towers.night : art.towers.day, 0, 0, 209);

    // The lamplighter walks out along the parapet, once an evening.
    const round = s.lampRound();
    if (round !== null) {
      const from = Math.max(0, Math.min(2.99, round));
      const [a, b] = [art.lamps[Math.floor(from)], art.lamps[Math.floor(from) + 1]];
      const f = Math.max(0, Math.min(1, ((from % 1) - 0.25) / 0.75));
      const x = a[0] + (b[0] - a[0]) * f + (round < 0 ? -round * 60 : 0) - 7;
      if (round < 3.4) s.figure(TOWER, "lamplighter", f > 0 && f < 1 ? "walk" : "light", x, a[2] + (b[2] - a[2]) * f + (round < 0 ? -round * 16 : 0) + 3, { flip: true, size: "s" });
    }
    art.lamps.forEach(([x, y], n) => {
      if (n > 0 && s.lit(220 + n)) s.halo(TOWER, { x, y, r: 9 - n, strength: 0.32, tint: [1, 0.82, 0.5] });
    });

    // Boats: two stay in, one belongs to the fisher.
    const bob = (n: number) => (Math.sin(s.t * 0.55 + n * 2.1) > 0.35 ? 1 : 0);
    mirror(s, JETTY, art.jetty, 0, 0, 227);
    boat(s, JETTY, art, "old", 122, 221 + bob(1));
    bulbs(s, art, "old", 122, 221 + bob(1), 3);
    const here = s.here("fisher");
    const home = hour < 4.2 || hour >= 17.2;
    if (home) {
      boat(s, JETTY, art, "home", BERTH[1], BERTH[2] + bob(0), true);
      bulbs(s, art, "home", BERTH[1], BERTH[2] + bob(0), 0, true);
    }
    if (here) {
      // He comes from the shed along the jetty, and goes home the same way.
      const since = (hour - here.from) * 3600;
      const left = (here.to - hour) * 3600;
      const out = here.act === "leave";
      const ashore = out ? Math.max(0, 1 - since / WALK_S) : Math.max(0, 1 - left / WALK_S);
      const way = out ? Math.max(0, (since - CAST_OFF_S) / (since + left - CAST_OFF_S)) : 1 - Math.min(1, since / (since + left - UNLOAD_S));
      if (ashore > 0) s.figure(JETTY, "fisher", "walk", 226 - 92 * ashore, 212, { flip: !out, size: "s" });
      under(s, art, way, !out, ashore === 0);
    }
    gulls(s, art);
    if (s.lit(200)) s.halo(QUAY, { x: 136, y: 202, r: 15, strength: 0.34, tint: [1, 0.82, 0.5] });
    s.snow(JETTY, { share: 0.5, top: 60, bottom: 306, seed: 9 });
    s.specks(CLOSE, isFireworks(s.m) ? 3 : 8);
  },
};
