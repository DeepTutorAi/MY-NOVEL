// Behind the great clock of the church tower. The hands show the real Thai time, seen from the back, so they run the other way
// round. Nobody lives here but pigeons; late on some nights an owl sits in the open window.

import { chance, moonAt, sunAt } from "../town-core";
import type { PlaceModule, Stage } from "../types";

const SKY = 0;
const FAR = 1;
const AIR = 2;
const WALL = 3;
const WORKS = 4;
const FRONT = 5;
const NEAR = 6;

const FACE = { x: 334, y: 151 };
/** Where sun and moon cross the clear pane: first and last column, highest row, and the row they rise from. */
const PATH = [284, 384, 118] as const;
const HORIZON = 176;
/** Upper edge of the pigeons' beam. */
const PERCH = 136;
const LAMPS = 204;
const SILL = { x: 111, y: 189 };

/** Seconds between two strokes of the bell. */
const STROKE = 2.8;
/** Seconds between two beats of the pendulum; the wheels move on at each. */
const BEAT = 2;
/** Where each pigeon sits, in two small companies. */
const HOMES = [103, 114, 166, 177, 187];

const ease = (x: number): number => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

/** Seconds since the bell began to ring and how many strokes it has to give; null when it is silent. */
function ringing(s: Stage): { at: number; strokes: number } | null {
  const { hour, month, date } = s.m;
  const at = (hour % 1) * 3600;
  const full = Math.floor(hour);
  if (full >= 19 && full <= 23) return { at, strokes: full - 12 };
  const feast = (month === 12 && date === 25) || (month === 1 && date === 1);
  return full === 0 && feast ? { at, strokes: 12 } : null;
}

/** The two hands: tapered, with a counterweight, dark against the glass. */
function hands(s: Stage): void {
  const minutes = s.m.hour * 60;
  // The minute hand waits and then moves on by half a minute, with a small tremble.
  const step = Math.floor(minutes * 2) / 2;
  const since = (minutes - step) * 60;
  const tremble = since < 0.2 ? 0.014 : since < 0.4 ? -0.007 : 0;
  const long = -Math.PI / 2 - ((step % 60) / 60) * Math.PI * 2 + tremble;
  const short = -Math.PI / 2 - (((step / 60) % 12) / 12) * Math.PI * 2;
  for (const [angle, reach, belly, wide] of [[short, 43, 27, 8], [long, 68, 44, 5]] as const) {
    const at = (d: number): [number, number] => [FACE.x + Math.cos(angle) * d, FACE.y + Math.sin(angle) * d];
    s.ray(WALL, ...at(0), { angle, length: belly, from: 3, to: wide, paint: "ink" });
    s.ray(WALL, ...at(belly - 1), { angle, length: reach - belly, from: wide, to: 1, paint: "ink" });
    s.ray(WALL, ...at(0), { angle: angle + Math.PI, length: 15, from: 3, to: 5, paint: "ink" });
    const [x, y] = at(-15);
    s.prop(WALL, "tail", x - 5, y - 5);
  }
  s.prop(WALL, "cap", FACE.x - 5, FACE.y - 5);
  floorLight(s, long, short);
}

/** The face laid on the boards as a round light with the shadows of ring and hands. It wanders with the sun, and with the moon
 * once the lamps are out. */
function floorLight(s: Stage, long: number, short: number): void {
  const day = s.dark < 0.6;
  const from = day ? sunAt(s.m) : s.lit(LAMPS) ? null : moonAt(s.m);
  if (!from) return;
  const x = Math.round(FACE.x + 6 + (0.5 - from.across) * 76);
  const y = 246;
  const [wide, high] = [64, 13];
  const joints = s.data.joints as number[];
  const low = s.m.hour < 8.2 || s.m.hour > 15.8;
  const paint = !day ? "peri" : low ? "peach" : "cream";
  const half = (row: number, share: number) => Math.round(wide * share * Math.sqrt(Math.max(0, 1 - ((row + 0.5) / (high * share)) ** 2)));
  for (let row = -high; row < high; row++) {
    if (joints.includes(y + row + 1)) continue;
    const edge = half(row, 1);
    const pane = half(row, 0.66);
    const inner = half(row, 0.58);
    if (pane === 0) s.box(WALL, x - edge, y + row, edge * 2, 1, paint);
    else {
      s.box(WALL, x - edge, y + row, edge - pane, 1, paint);
      s.box(WALL, x + pane, y + row, edge - pane, 1, paint);
      if (inner > 0) s.box(WALL, x - inner, y + row, inner * 2, 1, paint);
    }
  }
  for (const [angle, reach] of [[short, 0.56], [long, 0.9]] as const) {
    // The oval is flat, so the hands shorten as they turn towards us.
    const [dx, dy] = [Math.cos(angle) * wide * reach, -Math.sin(angle) * high * reach];
    s.ray(WALL, x, y, { angle: Math.atan2(dy, dx), length: Math.hypot(dx, dy), from: 2, to: 1, paint: day ? "slate" : "indigo" });
  }
}

/** Wheels, pendulum and weight. */
function works(s: Stage, shade: 0 | 1): void {
  const beat = Math.floor(s.t / BEAT);
  for (const [name, [x, y, many]] of Object.entries(s.data.wheels as Record<string, number[]>)) s.prop(WORKS, `${name}${beat % many}`, x, y, false, shade);
  const swing = Math.sin((s.t / BEAT) * Math.PI) * 0.085;
  const angle = Math.PI / 2 + swing;
  s.ray(WORKS, 447, 60, { angle, length: 142, from: 2, paint: shade === 0 ? "coral" : "mauve" });
  s.prop(WORKS, "bob", 447 + Math.cos(angle) * 146 - 10, 60 + Math.sin(angle) * 146 - 10, false, shade);
  // Wound up at eight in the morning; the weight sinks for a day.
  const sunk = ((s.m.hour + 16) % 24) / 24;
  const top = Math.round(150 + sunk * 62);
  for (let y = 146; y < top; y += 3) s.box(WORKS, 156, y, y % 2 ? 1 : 2, 2, "ink");
  s.prop(WORKS, "weight", 150, top, false, shade);
}

function bell(s: Stage, shade: 0 | 1): void {
  const ring = ringing(s);
  const going = ring && ring.at < ring.strokes * STROKE + 5;
  const loud = going ? ease(ring.at / 2) * (1 - ease((ring.at - ring.strokes * STROKE) / 5)) : 0;
  const lean = Math.sin(((ring?.at ?? 0) / STROKE) * Math.PI) * loud;
  s.prop(FRONT, `bell${3 + Math.round(lean * 3)}`, 372, 43, false, shade);
  // The rope with its woollen grip goes up and down with the bell.
  const pull = Math.round(lean * 6);
  s.box(FRONT, 467, 40, 1, 190 + pull, "peach");
  for (let k = 0; k < 6; k++) s.box(FRONT, 466, 168 + k * 4 + pull, 3, 4, k % 2 ? "white" : "red");
  s.box(FRONT, 466, 229 + pull, 3, 3, "peach");
}

function pigeons(s: Stage): void {
  const ring = ringing(s);
  const stir = ring ? ring.strokes * STROKE + 6 : 0;
  const up = ring && ring.at < stir ? ease((ring.at - 0.4) / 1.6) * (1 - ease((ring.at - stir + 5) / 5)) : 0;
  const awake = s.m.hour > 6.4 && s.m.hour < 17.4;
  HOMES.forEach((home, n) => {
    if (up > 0) {
      // Round under the roof while it rings, then each back to its own place.
      const a = s.t * (1.1 + n * 0.13) + n * 1.7;
      const x = home + up * (Math.cos(a) * (60 + n * 9) + (n % 2 ? 70 : 20));
      s.figure(FRONT, "pigeon", "fly", x, PERCH - up * (34 + n * 7 + Math.sin(a * 1.7) * 13), { size: "m", flip: Math.sin(a) > 0, shift: n * 0.3 });
      return;
    }
    if (!awake) {
      s.prop(FRONT, "doze", home - 4, PERCH - 6, n % 2 === 0, s.lit(LAMPS) ? 0 : 1);
      return;
    }
    const { n: turn, f, r } = s.beat(11, 20 + n);
    const spot = (k: number) => home + (chance(k, n, 5) - 0.5) * 22;
    const [from, to] = [spot(turn - 1), spot(turn)];
    const flutter = r > 0.8 && f < 0.16;
    const x = from + (to - from) * ease(f / 0.16);
    if (flutter) s.figure(FRONT, "pigeon", "fly", x, PERCH - Math.sin((f / 0.16) * Math.PI) * 13, { size: "m", flip: to < from });
    else s.figure(FRONT, "pigeon", f > 0.3 && r < 0.45 ? "peck" : "stand", x, PERCH, { size: "m", flip: to < from, shift: n });
  });
  // By day one of them now and then crosses the sky outside.
  const { f, r } = s.beat(23, 40);
  if (awake && f < 0.3 && r < 0.6) s.figure(AIR, "pigeon", "fly", 270 + (f / 0.3) * 130, 150 - r * 40 + Math.sin(f * 20) * 4, { size: "s" });
}

/** On two nights of three it comes in from the dark, sits on the sill, looks about and leaves again. */
function owl(s: Stage): void {
  const { hour, day } = s.m;
  if (chance(day, 81) > 0.7) return;
  const from = 0.7 + 0.9 * chance(day, 82);
  const to = from + 1.6 + 1.2 * chance(day, 83);
  const inside = Math.min(hour - from, to - hour) * 3600;
  if (inside < 0) return;
  if (inside < 4) {
    const away = 1 - ease(inside / 4);
    s.prop(AIR, `glide${Math.floor(s.t * 4) % 2}`, SILL.x - 9 + away * 34, SILL.y - 14 - away * 26, hour - from < to - hour);
    return;
  }
  const { f, r } = s.beat(7, 60);
  s.prop(WALL, r < 0.35 && f < 0.6 ? "owl2" : r > 0.5 && f < 0.04 ? "owl1" : "owl0", SILL.x - 7, SILL.y - 16, r < 0.17);
}

export const place: PlaceModule = {
  planes: [{ depth: 0.3, picture: "far" }, { depth: 0.55 }, { depth: 0.9, picture: "wall" }, { depth: 1.05, picture: "works" }, { depth: 1.2 }, { depth: 1.6 }],
  sky: { top: 86, horizon: HORIZON, path: PATH, clouds: 150 },
  live(s) {
    const lamps = s.lit(LAMPS);
    const shade = !lamps && s.dark > 0.5 ? 1 : 0;
    s.fireworks(SKY, { left: 292, right: 376, top: 112, ground: 170 });
    s.snow(AIR, { share: 1.3, left: 90, right: 390, top: 90, bottom: 206 });

    s.local(0, s.dark > 0.75);
    s.local(1, s.m.hour > 16.9 || s.m.hour < 5.2);
    for (const x of [306, 341, 362, 112]) s.smoke(FAR, x, 184, { size: 2, inks: ["mist", "haze"], strength: 0.5 + 0.5 * s.crowd });
    hands(s);
    const moon = s.dark > 0.4 ? moonAt(s.m) : null;
    if (moon) {
      const foot = HORIZON + 12;
      s.halo(SKY, { x: PATH[0] + (PATH[1] - PATH[0]) * moon.across, y: foot - (foot - PATH[2]) * moon.up, r: 38, strength: 0.3, tint: [0.75, 0.85, 1] });
    }

    works(s, shade);
    s.prop(NEAR, `fore${Math.floor(s.t / BEAT) % 24}`, 405, 236);
    bell(s, shade);
    pigeons(s);
    owl(s);

    if (s.lit(212)) {
      const [x, y] = s.data.lantern as [number, number];
      s.halo(WORKS, { x, y, r: 26, strength: 0.26 + 0.05 * s.beat(0.5, 3).r, tint: [1, 0.66, 0.3] });
    }
    // Dust in the light of the glass.
    if (s.dark < 0.5) {
      for (let n = 0; n < 9; n++) {
        const a = (s.t * 0.012 + chance(n, 90)) % 1;
        s.box(FRONT, 286 + chance(n, 91) * 110 + Math.sin(s.t * 0.2 + n) * 7, 168 + a * 70, 1, 1, "cream");
      }
    }
  },
};
