// The back lane behind the bakery. In the small hours everything is blue but one window and one door; then the bread comes.

import type { PlaceModule, Stage } from "../types";

const FAR = 1;
const AIR = 2;
const INSIDE = 3;
const LANE = 4;
const NEAR = 5;

/** The place's own circuits. */
const LIGHT_ON_SNOW = 0;
const LAMP_INSIDE = 1;
const OVEN = 2;

const SILL = 196;
/** Rows the feet stand on: inside the bakehouse, beside its door, on the path in front. */
const FLOOR = 207;
const DOORSTEP = 225;
const PATH = 236;
/** Columns in the bakehouse: the oven, the table, the open hatch. */
const AT_OVEN = 362;
const AT_TABLE = 376;
const AT_HATCH = 403;
const AT_DOOR = 293;
const FIRST_IN_LINE = 429;
const CRATE = 262;

const SHUT = 11.25;
const OPEN = 2.75;
const SELLING = 7.25;
const WASHING = [11.8, 16.1] as const;
/** One customer after another, in seconds. */
const SERVE_S = 52;
const LOAVES = 7;

const share = (x: number, from: number, to: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));
const seconds = (hours: number) => hours * 3600;

/** Walks from one column to another at a calm pace and says whether the way is still being walked. */
function way(from: number, to: number, gone: number, pace = 15): { x: number; walking: boolean; left: boolean } {
  const far = Math.abs(to - from);
  const done = Math.min(far, Math.max(0, gone * pace));
  return { x: from + Math.sign(to - from) * done, walking: gone > 0 && done < far, left: to < from };
}

/** Bread cooling on the sill: more from half past five, fewer once it is sold. */
function loaves(hour: number): number {
  if (hour < 5.5 || hour > SHUT) return 0;
  if (hour < SELLING) return 1 + Math.floor(share(hour, 5.5, 7.1) * (LOAVES - 1));
  return Math.ceil(LOAVES * (1 - share(hour, 8.2, 11.1)));
}

function bread(s: Stage): void {
  const many = loaves(s.m.hour);
  for (let n = 0; n < many; n++) {
    const x = 326 + n * 9;
    s.prop(LANE, n % 4 === 3 ? "bun" : "loaf", x, SILL - (n % 4 === 3 ? 5 : 6));
    if (n % 2 === 0 || n === many - 1) s.smoke(LANE, x + 4, SILL - 7, { size: 3, pace: 0.1, inks: ["white", "mist"], seed: n * 7 + 3, strength: s.m.hour < 8.5 ? 0.8 : 0.45 });
  }
}

/** The baker behind her window: at the table, at the oven, at the hatch. */
function baker(s: Stage, toDoor: number): void {
  const post = s.here("baker");
  if (!post) return;
  const inside = (pose: string, x: number, flip = false) => s.figure(INSIDE, "baker", pose, x, FLOOR, { size: "m", flip });
  if (toDoor > 0) {
    s.figure(LANE, "baker", toDoor < 0.55 ? "tray" : "stand", AT_DOOR, 215, { size: "m", flip: true, frame: 0 });
    return;
  }
  if (post.act === "sell") {
    const { f, r } = s.beat(SERVE_S, 0);
    if (r < 0.75 && f > 0.3 && f < 0.52) {
      // Back to the shelf for another loaf.
      const there = f < 0.41;
      const x = there ? AT_HATCH - (f - 0.3) * 260 : AT_HATCH - (0.52 - f) * 260;
      inside(there ? "walk" : "tray", x, there);
    } else inside("lean", AT_HATCH);
    return;
  }
  const turn = 64;
  const { f } = s.beat(turn, 4);
  if (post.act === "knead" ? f < 0.68 : f < 0.3) return inside("knead", AT_TABLE);
  const g = (f - (post.act === "knead" ? 0.68 : 0.3)) * turn;
  if (post.act === "knead") {
    const back = way(AT_OVEN - 2, AT_TABLE, g - 15);
    return g < 1 ? inside("tray", AT_TABLE - g * 14, true) : g < 15 ? inside("stand", AT_OVEN - 2, true) : inside(back.walking ? "walk" : "knead", back.x);
  }
  if (g < 1) return inside("walk", AT_TABLE - g * 14, true);
  if (g < 12) return inside("stand", AT_OVEN - 2, true);
  if (g < 15) return inside("tray", AT_OVEN - 2 + (g - 12) * 14);
  if (g < 38) return inside("lean", AT_HATCH);
  const home = way(AT_HATCH, AT_TABLE, g - 38);
  inside(home.walking ? "walk" : "knead", home.x, home.walking);
}

/** People who come for bread: they wait in line along the wall, buy, and go away through the lane. */
function customers(s: Stage): void {
  const { hour, day } = s.m;
  const at = s.t / SERVE_S;
  const now = Math.floor(at);
  const f = at - now;
  const guest = s.here("driver") ?? s.here("writer");
  const comes = (n: number) => {
    const then = hour + ((n - at) * SERVE_S) / 3600;
    if (then < SELLING + 0.03 || then > (guest ? 0 : 10.9)) return false;
    const often = then < 9.2 ? 0.9 : 0.5;
    return s.beat(1e9, n + day).r < often;
  };
  const who = (n: number) => `p${1 + (n % 4)}`;
  const leaves = 0.72;
  const ease = (x: number) => x * x * (3 - 2 * x);
  // How far the one served now has cleared the first place.
  const gone = ease(share(f, leaves + 0.02, leaves + 0.1));
  for (let n = now + 2; n > now; n--) {
    if (!comes(n)) continue;
    let ahead = comes(now) ? 1 - gone : 0;
    if (n === now + 2 && comes(now + 1)) ahead += 1;
    const place = FIRST_IN_LINE + 1 + ahead * 17;
    const steps = gone > 0 && gone < 1 && comes(now);
    if (n === now + 2) {
      const come = way(560, place, f * SERVE_S - 4, 17);
      s.figure(LANE, who(n), come.walking || steps ? "walk" : "stand", come.x, DOORSTEP - 1, { size: "m", flip: true, shift: n });
    } else s.figure(LANE, who(n), steps ? "walk" : "stand", place, DOORSTEP - 1, { size: "m", flip: true, shift: n });
  }
  for (const n of [now - 1, now]) {
    if (!comes(n)) continue;
    const since = (at - n - leaves) * SERVE_S;
    if (since < 0) s.figure(LANE, who(n), "stand", FIRST_IN_LINE, DOORSTEP - 1, { size: "m", flip: true, shift: n });
    else {
      const x = FIRST_IN_LINE - since * 17;
      if (x > 20) s.figure(LANE, who(n), "walk", x, DOORSTEP - 1 + Math.min(PATH - DOORSTEP, since * 7), { size: "m", flip: true, shift: n });
    }
  }
}

/** The old man waits on a crate where the warm air comes out, and his dog beside him. */
function oldMan(s: Stage, toDoor: number): void {
  const post = s.here("grandpa");
  if (!post) return;
  const since = seconds(s.m.hour - post.from);
  const left = seconds(post.to - s.m.hour);
  const fed = since / (since + left) > 0.5 && toDoor === 0;
  const m = { size: "m" } as const;
  const dog = (pose: string, x: number, flip = false) => s.figure(LANE, "dog", pose, x, DOORSTEP + 3, { ...m, flip });
  const come = way(40, CRATE - 6, since);
  const go = way(CRATE, 40, 16 - left);
  if (left < 16) {
    s.figure(LANE, "grandpa", "carry", go.x, DOORSTEP + 2, { ...m, flip: true });
    dog("walk", go.x - 22, true);
  } else if (come.walking) {
    s.figure(LANE, "grandpa", "walk", come.x, DOORSTEP + 2, m);
    dog("walk", come.x - 24);
  } else if (toDoor > 0) {
    s.figure(LANE, "grandpa", toDoor > 0.55 ? "carry" : "stand", CRATE + 6, DOORSTEP, { ...m, frame: 0 });
    dog("wag", CRATE - 16);
  } else {
    const { f, r } = s.beat(26, 6);
    if (r < 0.3 && f < 0.4) s.figure(LANE, "grandpa", "pat", CRATE - 2, DOORSTEP, { ...m, flip: true });
    else s.figure(LANE, "grandpa", fed && r > 0.5 ? "warm" : "sit", CRATE - 2, DOORSTEP, m);
    if (fed) {
      s.prop(LANE, "loaf", CRATE + 5, DOORSTEP - 13);
      s.prop(LANE, "crumb", CRATE - 14, DOORSTEP + 2);
      dog(f < 0.5 ? "wag" : "lie", CRATE - 26);
    } else dog(r > 0.6 && f < 0.5 ? "look" : r < 0.3 && f < 0.4 ? "wag" : "sit", CRATE - 24);
  }
}

/** Those of the town who stop by later in the morning. */
function visitors(s: Stage): void {
  const m = { size: "m" } as const;
  const writer = s.here("writer");
  if (writer) {
    const since = seconds(s.m.hour - writer.from);
    const left = seconds(writer.to - s.m.hour);
    const come = way(40, CRATE - 2, since);
    const go = way(CRATE, 40, 16 - left);
    if (left < 16) s.figure(LANE, "writer", "walk", go.x, DOORSTEP + 2, { ...m, flip: true });
    else if (come.walking) s.figure(LANE, "writer", "walk", come.x, DOORSTEP + 2, m);
    else {
      s.figure(LANE, "writer", "sit", CRATE - 2, DOORSTEP, m);
      s.prop(LANE, "roll", CRATE + 7, DOORSTEP - 13);
      s.smoke(LANE, CRATE + 9, DOORSTEP - 15, { size: 2, pace: 0.1, inks: ["white", "mist"], strength: 0.6 });
    }
  }
  const driver = s.here("driver");
  if (driver) {
    const since = seconds(s.m.hour - driver.from);
    const left = seconds(driver.to - s.m.hour);
    const come = way(540, FIRST_IN_LINE, since);
    const go = way(FIRST_IN_LINE, 40, 27 - left);
    const { f, r } = s.beat(40, 8);
    if (left < 27) s.figure(LANE, "driver", "walk", go.x, DOORSTEP + 2, { ...m, flip: true });
    else s.figure(LANE, "driver", come.walking ? "walk" : r < 0.3 && f < 0.1 ? "wave" : "stand", come.x, DOORSTEP, { ...m, flip: true });
  }
}

const CLOTHES = [["wash1", 207], ["wash0", 219], ["wash2", 235], ["wash2", 240], ["wash3", 246], ["wash4", 257]] as const;

/** Shirts, a sheet and socks between the houses, stirred by the wind now and then. */
function washing(s: Stage): void {
  const out = share(s.m.hour, WASHING[0], WASHING[0] + 0.05);
  const back = share(s.m.hour, WASHING[1], WASHING[1] + 0.05);
  CLOTHES.forEach(([name, x], n) => {
    if (n >= out * CLOTHES.length || n < back * CLOTHES.length) return;
    const t = (x + 4 - 203) / 70;
    const gust = s.beat(9, 12).r > 0.45 ? Math.sin(s.t * 1.9 + n * 0.9) : 0;
    s.prop(LANE, name, x + (gust > 0.55 ? 1 : 0), Math.round(154 - 2 * t + 16 * t * (1 - t)));
  });
}

function singers(s: Stage): void {
  const post = s.here("singers");
  if (!post) return;
  const since = seconds(s.m.hour - post.from);
  const left = seconds(post.to - s.m.hour);
  for (let n = 0; n < 3; n++) {
    const place = 253 + n * 17;
    const come = way(-10 - n * 20, place, since);
    const go = way(place, 580, 26 - left);
    const x = left < 26 ? go.x : come.x;
    const walking = left < 26 || come.walking;
    s.figure(LANE, `singer${n + 1}`, walking ? "walk" : "sing", x, PATH - 5 + (n % 2) * 3, { size: "m", shift: n * 0.7 });
  }
  if (since < 60 || left < 40) return;
  // Two who stopped to listen.
  s.figure(LANE, "p4", "stand", 326, PATH - 3, { size: "m", flip: true });
  s.figure(LANE, "p2", "stand", 350, PATH, { size: "m", flip: true, shift: 0.6 });
}

/** The cat has the lane to itself after dark; by day pigeons look for crumbs. */
function animals(s: Stage): void {
  const { hour } = s.m;
  if (hour > 16.6 || hour < 6.6) {
    const { f, r } = s.beat(48, 14);
    const pose = r < 0.4 ? "curl" : r < 0.5 && f < 0.1 ? "stretch" : "sit";
    s.figure(LANE, "cat", pose, 187, 197, { size: "m", flip: r > 0.8 });
  } else if (!s.here("grandpa") && hour > 8.5) {
    for (let n = 0; n < 4; n++) {
      const { f, r, n: turn } = s.beat(23 + n * 5, 20 + n);
      if (r < 0.25) continue;
      const x = 300 + n * 19 + ((turn * 13) % 11);
      s.figure(LANE, "pigeon", f < 0.55 ? "peck" : "stand", x, 230 + (n % 3) * 4, { size: "m", flip: (turn + n) % 2 === 0, shift: n });
    }
  }
}

/** The church keeps the real time. */
function churchClock(s: Stage): void {
  const [x, y] = s.data.clock as [number, number];
  s.ray(FAR, x + 0.5, y + 0.5, { angle: ((s.m.hour % 1) - 0.25) * Math.PI * 2, length: 3.6, paint: "ink" });
  s.ray(FAR, x + 0.5, y + 0.5, { angle: ((s.m.hour % 12) / 12 - 0.25) * Math.PI * 2, length: 2.2, paint: "ink" });
}

export const place: PlaceModule = {
  planes: [{ depth: 0.45, picture: "far" }, { depth: 0.72 }, { depth: 0.95, picture: "inside" }, { depth: 1, picture: "lane" }, { depth: 1.6, picture: "near" }],
  sky: { top: 60, horizon: 136, path: [300, 460, 80], clouds: 300 },
  live(s) {
    const { hour } = s.m;
    const { chimney, smoke } = s.data as { chimney: [number, number]; smoke: [number, number][] };
    const open = hour > OPEN && hour < SHUT;
    const post = s.here("grandpa");
    // Half way through his wait she comes to the door with a loaf for him.
    const toDoor = post && post.act === "bread" ? share(seconds(s.m.hour - (post.from + post.to) / 2), -20, 20) % 1 : 0;

    s.local(LAMP_INSIDE, open);
    s.local(OVEN, open && s.beat(0.5, 2).r > 0.2);
    s.local(LIGHT_ON_SNOW, open && s.dark > 0.25);

    s.fireworks(0, { left: 290, right: 440, top: 84, ground: 140 });
    for (const [x, y] of smoke) s.smoke(FAR, x, y, { inks: ["mist", "haze"], strength: 0.4 + 0.5 * s.crowd });
    churchClock(s);
    s.snow(AIR, { share: 0.9 });

    baker(s, toDoor);
    if (open) {
      s.prop(LANE, "leaf", 306, 164);
      if (hour < SELLING) s.prop(INSIDE, "table", 356, 187);
    } else {
      s.prop(LANE, "shutters", 326, 152);
      s.prop(LANE, "door", 284, 168);
      if (s.lit(200)) s.prop(LANE, "pool", 222, 213);
    }
    if (hour > 9.7 && hour < 14.6 && s.weather.snow < 0.45) s.prop(LANE, "sun", 290, 217);

    const fire = open ? 1 : hour < 14 && hour > SHUT ? 0.5 : 0;
    if (fire > 0) {
      s.smoke(LANE, chimney[0], chimney[1], { size: 11, pace: 0.045, inks: ["white", "mist"], strength: fire });
      s.smoke(LANE, chimney[0] + 1, chimney[1] + 3, { size: 7, pace: 0.06, inks: ["pinkl", "mist"], seed: 77, strength: fire * 0.9 });
    }
    if (hour > SELLING && hour < SHUT) {
      s.prop(LANE, "awning", 312, 141);
      s.prop(LANE, "flap", 390, SILL - 2);
    }
    bread(s);
    washing(s);
    customers(s);
    oldMan(s, toDoor);
    visitors(s);
    animals(s);
    singers(s);
    if (!s.here("singers") && (hour < 7 || hour > 11.4)) s.stroll(LANE, { y: PATH, from: 0, to: 560, who: ["p1", "p2", "p3", "p4"], size: "m", pace: 14, every: 34, seed: 5 });
    s.snow(LANE, { share: 0.5, seed: 9, bottom: 250 });

    if (s.lit(211)) {
      s.halo(LANE, { x: 375, y: 178, r: 74, strength: 0.17, tint: [1, 0.66, 0.34] });
      s.halo(LANE, { x: 294, y: 194, r: 30, strength: 0.16, tint: [1, 0.66, 0.34] });
    }
    if (s.lit(200)) s.halo(LANE, { x: 273, y: 167, r: 14, strength: 0.26, tint: [1, 0.8, 0.5] });
    s.specks(NEAR, 8);
  },
};

