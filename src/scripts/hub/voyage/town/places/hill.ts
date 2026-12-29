// On the hill. A cabin deep in snow, a long slope, and below it the whole town, small enough to cover with a hand.

import { whereIs, type Moment } from "../town-core";
import type { PlaceModule, Stage } from "../types";

const VALLEY = 2;
const AIR = 3;
const HERE = 4;
const CLOSE = 6;

type Point = readonly [x: number, y: number];
interface Art {
  smoke: Point[];
  chimney: Point;
  arch: Point;
  deck: number;
  posts: Point[];
  /** The way the sled takes, and the way back up on foot. */
  run: Point[];
  up: Point[];
  /** Row of the snow's edge at every column. */
  edge: number[];
  tree: Point;
}

/** A point part of the way along a line of evenly spaced points. */
function along(points: readonly Point[], f: number): Point {
  const at = Math.max(0, Math.min(0.9999, f)) * (points.length - 1);
  const n = Math.floor(at);
  const [a, b] = [points[n], points[n + 1]];
  return [a[0] + (b[0] - a[0]) * (at - n), a[1] + (b[1] - a[1]) * (at - n)];
}

/** The tram on its way over the bridge: a few pixels and a little light. */
function tram(s: Stage, art: Art): void {
  if (!s.tram) return;
  const gone = 226 + s.tram.s * 2.1;
  const x = Math.round(s.tram.way > 0 ? gone : 668 - gone);
  if (x > 440) return;
  const y = art.deck - 3 + (x > 360 ? Math.round((x - 360) * 0.05) : 0);
  s.prop(VALLEY, "tram", x, y, s.tram.way < 0);
  if (s.lit(210)) s.box(VALLEY, x + 1, y + 13, 5, 1, "amber");
}

/** One warm point under the first arch while the old man is at home. */
function fire(s: Stage, art: Art): void {
  if (whereIs("grandpa", s.m).place !== "bridge") return;
  const [x, y] = art.arch;
  const high = s.beat(0.45, 5).r;
  s.box(VALLEY, x, y, 1, 1, high > 0.5 ? "amber" : "coral");
  s.box(VALLEY, x, y + 1, 2, 1, "amber");
  s.halo(VALLEY, { x: x + 1, y, r: 5, strength: 0.2 + 0.12 * high, tint: [1, 0.55, 0.25] });
}

/** Hours the kid is up here on this day, or null when the sled stays at home. */
function sledding(m: Moment): { from: number; to: number } | null {
  for (const hour of [10, 16]) {
    const post = whereIs("kid", { ...m, hour });
    if (post.place === "hill") return post;
  }
  return null;
}

/** Up on foot with the sled behind, a rest at the top, and down in one long curve. */
const ROUND_S = 64;
function kid(s: Stage, art: Art): void {
  const post = s.here("kid");
  if (!post) return;
  const since = (s.m.hour - post.from) * 3600;
  const left = (post.to - s.m.hour) * 3600;
  const at = since % ROUND_S;
  // No new climb when it is nearly time to go home.
  if (left < ROUND_S - at) return;
  if (at < 34) {
    const [x, y] = along(art.up, at / 34);
    const [bx, by] = along(art.up, at / 34 - 0.045);
    s.prop(HERE, "sled", bx - 1, by - 2, true);
    for (let k = 1; k < 5; k++) s.box(HERE, x + 2 + ((bx - x - 2) * k) / 5, y - 5 + ((by - y + 5) * k) / 5, 1, 1, "plum");
    s.figure(HERE, "kid", "walk", x, y, { flip: true, fps: 6 });
  } else if (at < 41) {
    const [x, y] = art.run[0];
    s.prop(HERE, "sled", x + 3, y - 2);
    s.figure(HERE, "kid", at < 38 ? "stand" : "cheer", x - 3, y);
  } else if (at < 53) {
    const f = (at - 41) / 12;
    const [x, y] = along(art.run, f * f * (1.7 - 0.7 * f));
    s.figure(HERE, "kid", "sled", x, y + 2, { fps: 5 });
    for (let k = 1; k < 5; k++) s.box(HERE, x - 5 - k * 3, y - (k % 2) - k * 0.5 * f, 1 + (k % 2), 1, k > 2 ? "mist" : "white", k > 3);
  }
}

/** The fox comes by at dusk, stops, listens to the town, and trots on. */
function fox(s: Stage, art: Art): void {
  if (s.m.hour < 17.2 || s.m.hour > 19) return;
  const { f, r, n } = s.beat(88, 31);
  if (r > 0.94 || f > 0.8) return;
  const way = f / 0.8;
  const stop = 0.42;
  const wait = way > stop && way < stop + 0.3;
  const go = way < stop ? way : wait ? stop : way - 0.3;
  const right = n % 2 === 0;
  const x = Math.round(right ? 224 + go * 330 : 460 - go * 330);
  const y = Math.round(art.edge[x + 7] + 21 + Math.sin(x * 0.04) * 3);
  const step = Math.floor(s.t * 6) % 2;
  const look = way < stop + 0.05 ? "fox2" : way > stop + 0.26 ? "fox2" : s.beat(3, 8).f < 0.2 ? "fox2" : "fox3";
  s.prop(HERE, wait ? look : `fox${step}`, x, y - (wait && look === "fox3" ? 9 : 8), !right);
}

/** The owl keeps a post before the dark river from dusk to dawn. Only its head moves. */
function owl(s: Stage, art: Art): void {
  if (s.m.hour > 6.6 && s.m.hour < 19.2) return;
  const [x, y] = art.posts[4];
  const { r, f } = s.beat(7, 44);
  const head = f < 0.12 ? "owl0" : r < 0.3 ? "owl1" : r < 0.6 ? "owl2" : r < 0.72 ? "owl3" : "owl0";
  s.prop(HERE, s.beat(3.7, 45).f < 0.04 ? "owl3" : head, x - 3, y - 9);
}

/** Deer at first light, far down where the slope ends. */
function deer(s: Stage, art: Art): void {
  if (s.m.hour < 5.5 || s.m.hour > 8.2) return;
  const herd = [["stag", 334, 15, 0], ["doe", 356, 20, 1], ["doe", 374, 14, 0]] as const;
  herd.forEach(([name, x, down, flip], n) => {
    const { r, n: turn } = s.beat(17 + n * 4, 50 + n);
    const at = x + (turn % 3) * 2;
    s.prop(HERE, `${name}${r < 0.55 ? 1 : 0}`, at, art.edge[at] + down - (name === "stag" ? 13 : 10), flip > 0);
  });
}

/** Three voices and a lantern before the cabin. */
function singers(s: Stage): void {
  const post = s.here("singers");
  if (!post) return;
  const come = Math.min(1, ((s.m.hour - post.from) * 3600) / 24, ((post.to - s.m.hour) * 3600) / 24);
  for (let n = 0; n < 3; n++) {
    const x = 226 + n * 12 + (1 - come) * (150 + n * 6);
    const walking = come < 1;
    const leaving = s.m.hour > (post.from + post.to) / 2;
    s.figure(HERE, `singer${n + 1}`, walking ? "walk" : "sing", x, 231 + (n % 2) * 2 + (1 - come) * 24, { flip: walking ? !leaving : true, shift: n * 0.8 });
  }
  s.local(3, come === 1);
  const x = 266 + (1 - come) * 150;
  const y = 232 + (1 - come) * 24;
  s.box(HERE, x, y - 20, 1, 20, "ink");
  s.box(HERE, x - 2, y - 20, 3, 1, "ink");
  s.box(HERE, x - 3, y - 19, 3, 4, "cream");
  s.halo(HERE, { x: x - 2, y: y - 17, r: 24, strength: 0.32, tint: [1, 0.8, 0.45] });
}

export const place: PlaceModule = {
  planes: [{ depth: 0.2, picture: "mountains" }, { depth: 0.42, picture: "valley" }, { depth: 0.68 }, { depth: 1, picture: "cabin" }, { depth: 1.5, picture: "near" }, { depth: 1.9 }],
  sky: { top: 56, horizon: 148, path: [130, 430, 80], clouds: 330 },
  live(s) {
    const art = s.data as unknown as Art;
    const { hour } = s.m;
    // Heavy snow takes the mountains first, then the valley, row by row.
    const thick = s.weather.snow;
    [0.55, 0.66, 0.77, 0.88].forEach((from, n) => s.local(4 + n, thick > from));

    const runs = sledding(s.m);
    const since = runs && thick < 0.8 ? hour - runs.from : -1;
    s.local(0, since > 0.02);
    s.local(1, since > 0.012);
    s.local(2, since > 0.3);

    s.fireworks(1, { left: 220, right: 420, top: 82, ground: 160 });
    for (const [x, y] of art.smoke) s.smoke(VALLEY, x, y, { size: 2, pace: 0.07, inks: ["mist", "haze"], strength: 0.5 + 0.5 * s.crowd });
    tram(s, art);
    fire(s, art);
    if (s.lit(205)) s.halo(VALLEY, { x: art.tree[0], y: art.tree[1] + 2, r: 9, strength: 0.14, tint: [1, 0.86, 0.5] });
    s.snow(AIR, { top: 40, bottom: 260, share: 1.2, big: 0.1 });

    const asleep = hour > 1.5 && hour < 5.5;
    s.smoke(HERE, art.chimney[0], art.chimney[1], { size: 6, pace: 0.07, inks: ["white", "mist"], strength: asleep ? 0.55 : 1 });
    if (s.lit(200)) s.halo(HERE, { x: 194, y: 197, r: 16, strength: 0.32, tint: [1, 0.8, 0.45] });
    if (s.lit(208)) s.halo(HERE, { x: 164, y: 195, r: 21, strength: 0.18, tint: [1, 0.8, 0.45] });
    deer(s, art);
    owl(s, art);
    fox(s, art);
    kid(s, art);
    singers(s);
    s.snow(HERE, { share: 0.6, top: 40, bottom: 306, seed: 12 });
    s.specks(CLOSE, 10);
  },
};
