// Under the bridge, looking out over the river to the town. The old man's home: a drum with a fire, a mattress, a cart.
// He is out by day; towards evening he comes back, lights the fire, plays or warms his hands, sleeps, and on many nights
// has company. Everything near is a lit part of its own, so that each state is only a list of what stands there.

import { whereIs, type Moment } from "../town-core";
import type { PlaceModule, Stage } from "../types";

const FAR = 1;
const AIR = 2;
const WALLS = 3;
/** The sides of the arch again, before anyone who walks past its mouth. */
const MOUTH = 4;
const NEAR = 5;
const LENS = 6;
const QUAY = 175;
const DRUM = { x: 192, y: 187 };
const SPOUT = { x: 214, y: 174 };
/** The path along the river, just outside the arch. */
const PATH = 214;
const FAR_STOP = 236;
/** Seconds somebody takes to walk past the mouth of the arch. */
const PASSING_S = 24;

/** Small people on the far quay, eight pixels high. */
function farBank(s: Stage): void {
  for (let n = 0; n < 9; n++) {
    const { f, r, n: turn } = s.beat(70 + n * 9, n);
    if (r > s.crowd) continue;
    const right = turn % 2 === 0;
    const kind = "abcd"[n % 4];
    const x = right ? 130 + f * 310 : 440 - f * 310;
    const pause = f > 0.42 && f < 0.5;
    s.prop(FAR, kind + (pause ? 0 : Math.floor(s.t * 4 + n) % 2), pause ? (right ? 260 : 310) : x, QUAY - 8, !right);
  }
  if (!s.tram) return;
  // It rolls in, waits by the tree and rolls on.
  const { s: at, way } = s.tram;
  const x = at < 16 ? FAR_STOP - 230 * (1 - at / 16) ** 2 : at < 27 ? FAR_STOP : FAR_STOP + 1.5 * (at - 27) ** 2;
  if (x < 520) s.prop(FAR, "tram", way > 0 ? x : 2 * FAR_STOP - x, QUAY - 14, way < 0);
}

/** One of several slow pictures: `order` lists them, each stays for `hold` seconds. */
const turns = (s: Stage, order: readonly number[], hold: number, shift = 0): number => order[Math.floor(s.t / hold + shift) % order.length];

type Mood = "listen" | "drink" | "talk" | "laugh";
/** What one of the people round the fire is busy with; a good joke is shared, but one of them always gets it a little later. */
function mood(s: Stage, seed: number, late: number): { mood: Mood; f: number } {
  const joke = s.beat(23, 60);
  const since = joke.f * 23 - late;
  if (joke.r < 0.55 && since > 0 && since < 3.2) return { mood: "laugh", f: since / 3.2 };
  const { r, f } = s.beat(8.5, seed);
  return { mood: r < 0.24 ? "drink" : r < 0.62 ? "talk" : "listen", f };
}

/** Pictures of somebody with a tin cup: 0 listens, 1 drinks, 2 talks with a hand, 3 and 4 laugh. */
function withCup(s: Stage, name: "sip" | "mate", seed: number, late: number): string {
  const { mood: now, f } = mood(s, seed, late);
  if (now === "laugh") return `${name}${f < 0.8 ? 3 + (Math.floor(s.t * 5) % 2) : 3}`;
  if (now === "drink") return `${name}${f > 0.25 && f < 0.5 ? 1 : 0}`;
  if (now === "talk") return `${name}${f < 0.75 && Math.floor(f * 8) % 3 !== 2 ? 2 : 0}`;
  return `${name}0`;
}

/** The dog by the fire: mostly it sleeps, now and then it lifts its head or beats its tail. */
function restingDog(s: Stage): string {
  const { r, f } = s.beat(9, 3);
  return r < 0.45 ? "rest1" : r > 0.8 && f < 0.3 && Math.floor(s.t * 5) % 2 ? "rest2" : "rest0";
}

interface Home {
  /** Which shadows lie on walls, ground and the things that never move. */
  light: "" | "_away" | "_fire" | "_party";
  parts: string[];
  /** Strength of the fire. */
  fire: number;
  kettle: boolean;
}

/** On these nights nobody in the town stays alone, and the baker brings a cake. */
export function feast(m: Moment): boolean {
  const night = m.hour < 12 ? m.date - 1 : m.date;
  return m.month === 1 ? m.date === 1 && m.hour < 12 : night === 24 || night === 25 || night === 31;
}

/** Whether the driver sits by the fire. */
export const visited = (m: Moment): boolean => whereIs("driver", m).act === "company";

/** He is out without his cart, for a bowl of soup or for the new year's sky across the river; the fire waits for him. */
export const backSoon = (m: Moment): boolean => ["wait", "eat"].includes(whereIs("grandpa", m).act);

/** What stands under the arch now, from the back to the front. */
function home(s: Stage): Home {
  const man = s.here("grandpa");
  const evening = ["cart", "guitar", "bag", "fold", "rimkettle"];
  if (backSoon(s.m)) return { light: "_fire", parts: evening, fire: 0.6, kettle: true };
  if (!man) return { light: "_away", parts: ["fold"], fire: 0, kettle: false };
  const minutes = (s.m.hour - man.from) * 60;
  switch (man.act) {
    case "sleep": {
      const breath = (s.t % 4.2) / 4.2;
      const { f, r } = s.beat(5.5, 3);
      const chest = breath < 0.12 ? "man1" : breath < 0.42 ? "man2" : breath < 0.54 ? "man1" : "man0";
      const dog = r < 0.5 && f < 0.05 ? "dog2" : r > 0.6 && f < 0.3 && Math.floor(s.t * 6) % 2 ? "dog1" : "dog0";
      return { light: "", parts: ["cart", "guitar", "pack", "kettle", "boots", chest, dog], fire: 0.85, kettle: false };
    }
    case "wake": {
      const { f, r } = s.beat(17, 5);
      const stretch = r < 0.7 && f < 0.42 ? [0, 1, 2, 2, 2, 1][Math.floor((f / 0.42) * 6)] : 0;
      return { light: "_fire", parts: ["cart", "guitar", "pack", "kettle", `wake${turns(s, [0, 1, 0, 0, 2, 2], 2.6)}`, `stretch${stretch}`], fire: 0.6, kettle: false };
    }
    case "light": {
      const { f, r } = s.beat(12, 6);
      const feeds = r < 0.6 && f < 0.5;
      return { light: "_fire", parts: ["cart", "guitar", "bag", "fold", `light${feeds ? (f < 0.32 ? 1 : 2) : 0}`, "hark0"], fire: Math.min(1, 0.26 + minutes / 30), kettle: false };
    }
    case "guitar": {
      const phrase = s.beat(16, 7);
      const strum = `play${turns(s, phrase.r < 0.4 ? [0, 1, 0, 2] : phrase.r < 0.8 ? [1, 0, 2, 0] : [3, 2, 3, 3], 0.62)}`;
      const { r, f } = s.beat(7, 8);
      return { light: "_fire", parts: ["cart", "bag", "fold", "rimkettle", strum, r < 0.35 ? "hark2" : r > 0.7 && f < 0.4 && Math.floor(s.t * 4) % 2 ? "hark1" : "hark0"], fire: 1, kettle: true };
    }
    case "company": {
      if (!visited(s.m)) return { light: "_fire", parts: [...evening, "sip0", restingDog(s)], fire: 1, kettle: true };
      const baker = feast(s.m) ? [`guest${mood(s, 44, 0.9).mood === "laugh" ? 2 : turns(s, [0, 0, 1, 0, 0, 0], 3.7)}`, "cake"] : [];
      return { light: "_party", parts: [...evening, ...baker, withCup(s, "sip", 41, 0), withCup(s, "mate", 42, 0.5), restingDog(s), "bottle"], fire: 1, kettle: true };
    }
    default:
      return { light: "_fire", parts: [...evening, `warm${turns(s, [0, 1, 0, 2], 4.3)}`, restingDog(s)], fire: 1, kettle: true };
  }
}

/** A walker beyond the mouth of the arch; x is where the feet are. */
function walker(s: Stage, who: string, x: number, right: boolean, shift = 0): void {
  const name = `${who}${Math.floor(s.t * 2.6 + shift) % 6}`;
  const { feet, props } = s.data as { feet: Record<string, [number, number]>; props: Record<string, number[]> };
  const [ax, ay] = feet[name];
  s.prop(WALLS, name, right ? x - ax : x - (props[name][2] - 1 - ax), PATH - ay, !right);
}

/** He sets out with his cart or comes home with it, the driver arrives and leaves: all by the path along the river. */
function passing(s: Stage): void {
  const seconds = (hour: number) => (s.m.hour - hour) * 3600;
  const across = (since: number, right: boolean) => (right ? 190 + (since / PASSING_S) * 330 : 520 - (since / PASSING_S) * 330);
  const man = whereIs("grandpa", s.m);
  if (man.act === "push") {
    const out = s.m.hour < 12;
    const since = out ? seconds(man.from) : seconds(man.to) + PASSING_S;
    if (since >= 0 && since < PASSING_S) {
      const he = across(since, out);
      const ahead = out ? 1 : -1;
      walker(s, "dog.walk", he - 34 * ahead, out, 1.5);
      s.prop(WALLS, `cart${2 - (Math.floor(s.t * 5) % 3)}`, out ? he + 14 : he - 80, PATH - 54, out);
      walker(s, "grandpa.push", he, out);
    }
  }
  const at = (hour: number): Moment => ({ ...s.m, hour });
  const after = at(s.m.hour + PASSING_S / 3600);
  const before = at(Math.max(0, s.m.hour - PASSING_S / 3600));
  const sitting = visited(s.m);
  const comes = !sitting && visited(after);
  const goes = !sitting && visited(before);
  const x = comes ? across(seconds(whereIs("driver", after).from) + PASSING_S, false) : across(seconds(whereIs("driver", s.m).from), true);
  if (comes || goes) walker(s, "driver.walk", x, goes);
  if ((comes || goes) && feast(s.m)) walker(s, "baker.walk", x + (goes ? -26 : 26), goes, 2);
}

function burning(s: Stage, strength: number, wild: (n: number) => number): void {
  s.flame(NEAR, DRUM.x, DRUM.y, 36, 58, strength * (0.8 + 0.25 * (wild(0) + wild(1) - 1.2)));
  for (let k = 0; k < 7 * Math.min(1, strength * 1.3); k++) {
    const a = (s.t * 0.42 + k / 7) % 1;
    const seed = Math.floor(s.t * 0.42 + k / 7) * 7 + k;
    s.box(NEAR, DRUM.x - 10 + ((seed * 37) % 20) + Math.sin(a * 9 + seed) * 7 + a * 8, 170 - a * 74, 1, 1, a < 0.3 ? "cream" : a < 0.65 ? "amber" : "red", a > 0.85);
  }
  s.halo(NEAR, { x: DRUM.x, y: 168, r: 96, strength: strength * (0.15 + 0.03 * (wild(0) + wild(1) + wild(2))), tint: [1, 0.46, 0.2] });
  s.specks(LENS, 8, "ember");
}

export const place: PlaceModule = {
  planes: [{ depth: 0.42, picture: "town" }, { depth: 0.72 }, { depth: 1 }, { depth: 1 }, { depth: 1.16 }, { depth: 1.8 }],
  sky: { top: 60, horizon: 173, path: [170, 400, 78], clouds: 24 },
  live(s) {
    for (const [x, y] of s.data.smoke as [number, number][]) s.smoke(FAR, x, y, { inks: ["mist", "haze"], strength: 0.5 + 0.5 * s.crowd });
    farBank(s);
    s.water(FAR, 182, { gap: 2 });
    s.snow(AIR, { left: 60, right: 500, top: 60, bottom: 260 });
    s.fireworks(FAR, { left: 200, right: 390, top: 78, ground: 150 });

    const { light, parts, fire, kettle } = home(s);
    const embers = fire > 0 || (s.m.hour > 6 && s.m.hour < 8);
    const wild = (n: number) => 0.42 + 0.95 * wave(s.t * 2.3 + n * 9) + 0.28 * wave(s.t * 6.1 + n * 31);
    const day = 1 - s.dark;
    s.light([wild(0) * fire, wild(1) * fire, wild(2) * fire], s.lit(200) ? 0.6 : 0, 1 + 1.6 * day, 0.5 + 2.4 * day, 1 - 0.86 * day);
    for (let n = 0; n < 3; n++) s.local(n, embers && s.beat(0.45, n).r > 0.25);

    s.part(WALLS, "shell");
    if (light) s.part(WALLS, `shell${light}`);
    // Christmas has been: from midnight on something is in the green sock.
    if (s.m.month === 12 && s.m.date === 25) s.part(WALLS, "gift");
    if (light === "_away") s.prop(WALLS, s.m.hour < 11.5 ? "tracks" : "oldtracks", 262, 199);
    passing(s);
    s.part(MOUTH, "jambleft");
    s.part(MOUTH, "jambright");

    s.part(NEAR, `cast${light}`);
    for (const name of parts) s.part(NEAR, name);
    if (fire > 0) burning(s, fire, wild);
    if (kettle) s.smoke(NEAR, SPOUT.x, SPOUT.y, { size: 3, pace: 0.16, inks: ["white", "mist"], strength: 0.75 });
    if (s.lit(200)) s.halo(WALLS, { x: 360, y: 111, r: 24, strength: 0.24, tint: [1, 0.82, 0.5] });
    if (s.lit(205)) s.halo(FAR, { x: 292, y: 117, r: 9, strength: 0.22, tint: [1, 0.9, 0.6] });
    s.specks(AIR, 9);
  },
};

const wave = (x: number): number => 0.5 + 0.5 * Math.sin(x) * Math.sin(x * 0.61 + 1.3);
