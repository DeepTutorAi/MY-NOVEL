// The whale in the pool (pure): how it swims round the spiral, dives when the reader scrolls down, comes where
// it is called and leaps once in a visit. The page draws its strands along the spine this gives. World px: x
// from the middle of the window, y up from the water, z towards the reader.

import { clamp, mix, smooth, TAU } from "./silk-math";

/** Joints of the spine, from the nose to the flukes. */
export const JOINTS = 16;
/** The spine reaches a little past the body: the tips of the flukes trail behind it. */
export const SPAN = 1.08;
export const WHALE_PX = 480;
/** How the water lies to the eye: px down the window for a px towards the reader; for the body's own breadth
    the eye stands higher, so its back and flukes are seen. The same numbers stand in whale.vert.glsl. */
const TILT = 0.13;
const LEAN = 0.34;
const FAR = 1400;

/** Its round, an oval that is `flat` times as wide as it is deep, so it is seen from the side most of the time. */
const ROUND = { z: -160, r: 270, flat: 1.45 } as const;
/** Height of the body's middle at which the back is just under the surface. */
const DEEP = -50;
const CRUISE = 50;
const BEAT_S = 6;
/** Px between two remembered places of the head. */
const STRIDE = 8;
/** Its leap: height of the arc's top and half its width at the water. */
const ARC = { high: 60, half: 330, z: 195, speed: 190 } as const;

export type WhaleMode = "swim" | "sink" | "rise" | "dive" | "away" | "leap";
/** Something the water shows: a ring, drops thrown up, or the whale's breath. */
export interface Splash {
  kind: "ring" | "drops" | "breath";
  x: number;
  y: number;
  z: number;
  force: number;
}
export interface WhaleInput {
  /** The first screen is in view. */
  home: boolean;
  /** Nobody scrolls or points at anything. */
  calm: boolean;
  /** The pointer over the water. */
  light: { x: number; z: number } | null;
}

export interface Whale {
  /** x, y, z and roll of every joint. */
  readonly spine: Float32Array<ArrayBuffer>;
  readonly mode: WhaleMode;
  /** 0 while it is not there, 1 when it is. */
  readonly shown: number;
  readonly beat: number;
  readonly fins: number;
  step(dt: number, input: WhaleInput): Splash[];
  /** Comes up at that place and breathes. */
  call(x: number, z: number): void;
  /** Rests in a fine pose, for a scene that stands still. */
  rest(home: boolean): void;
}

const turn = (from: number, to: number) => {
  const d = (to - from) % TAU;
  return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
};

export function createWhale(rng: () => number, leapAfter: number): Whale {
  const spine = new Float32Array(JOINTS * 4);
  /** Heading and pitch of the head, newest last, one for every STRIDE px it swam. */
  let past: { heading: number; pitch: number }[] = [];
  let run = 0;
  let mode: WhaleMode = "swim";
  let t = 0;
  let since = 0;
  let shown = 0;
  let beat = rng() * TAU;
  let fins = rng() * TAU;
  let x = 0;
  let y = DEEP;
  let z = 0;
  let heading = 0;
  let pitch = 0;
  let roll = 0;
  /** How fast the pitch changes in a dive, so the back bends without a corner. */
  let nod = 0;
  let speed = CRUISE;
  let hand = rng() < 0.5 ? 1 : -1;
  let leapAt = leapAfter;
  let goal: { x: number; z: number; leap: boolean } | null = null;
  let splashes: Splash[] = [];
  let tailUp = false;
  let backUp = false;
  let breathed = true;
  /** The last time it sank was for the leap. */
  let leapt = false;

  /** Puts it somewhere else, as if it had always come from there. */
  const lay = (place: { x: number; y: number; z: number; heading: number }, slope: (behind: number) => number, bend = 0) => {
    ({ x, y, z, heading } = place);
    pitch = slope(0);
    run = 0;
    past = [];
    for (let d = Math.ceil((WHALE_PX * SPAN) / STRIDE) + 2; d >= 0; d -= 1) past.push({ heading: heading - bend * d * STRIDE, pitch: slope(d * STRIDE) });
  };

  const swimPose = (px: number, pz: number, way: number) => {
    lay({ x: px, y: DEEP + 8, z: pz, heading: way }, () => 0.02, hand / ROUND.r);
    mode = "swim";
    speed = CRUISE;
  };

  const pose = () => {
    // The body bends less than its way does; only an arc through the air is followed to the tail.
    const stiffH = 0.66;
    const stiffP = mode === "leap" ? 0 : mode === "dive" ? 0.22 : 0.4;
    const at = (behind: number) => {
      const f = clamp(past.length - 1 - behind / STRIDE, 0, past.length - 1);
      const i = Math.min(past.length - 2, Math.floor(f));
      const [a, b] = [past[i], past[i + 1]];
      return { heading: heading + (1 - stiffH) * turn(heading, a.heading + turn(a.heading, b.heading) * (f - i)), pitch: mix(mix(a.pitch, b.pitch, f - i), pitch, stiffP) };
    };
    const long = (WHALE_PX * SPAN) / (JOINTS - 1);
    let [px, py, pz] = [x, y, z];
    for (let i = 0; i < JOINTS; i += 1) {
      const s = (i / (JOINTS - 1)) * SPAN;
      const wave = WHALE_PX * (0.006 + 0.06 * s ** 2.4) * Math.sin(beat - 3.6 * s);
      spine.set([px, py + wave, pz, roll * (1 - 0.6 * s)], i * 4);
      const way = at((i + 0.5) * long);
      px -= Math.cos(way.pitch) * Math.cos(way.heading) * long;
      pz -= Math.cos(way.pitch) * Math.sin(way.heading) * long;
      py -= Math.sin(way.pitch) * long;
    }
  };

  const advance = (dt: number) => {
    const far = speed * dt;
    x += Math.cos(pitch) * Math.cos(heading) * far;
    z += Math.cos(pitch) * Math.sin(heading) * far;
    y += Math.sin(pitch) * far;
    run += far;
    while (run >= STRIDE) {
      run -= STRIDE;
      past.push({ heading, pitch });
      past.shift();
    }
  };

  const steer = (to: number, radius: number, dt: number) => {
    const most = (speed * dt) / radius;
    heading += clamp(turn(heading, to) * 1.3 * dt, -most, most);
  };
  const level = (depth: number, dt: number) => {
    pitch += (clamp((depth - y) / 130, -0.4, 0.4) - pitch) * Math.min(1, dt * 1.4);
  };
  const pace = (to: number, dt: number) => {
    speed += (to - speed) * Math.min(1, dt * 2.2);
  };
  const go = (next: WhaleMode) => {
    mode = next;
    nod = 0;
    since = 0;
  };

  /** Comes up out of the deep with the nose at that place when it reaches the surface. */
  const riseAt = (px: number, pz: number) => {
    // Outwards, so the whole body lies in the open water behind the head.
    const way = px > 0 ? 0 : Math.PI;
    const slope = 0.34;
    const from = 112;
    lay({ x: px - Math.cos(way) * (from / Math.tan(slope)), y: DEEP - from, z: pz, heading: way + 0.12 * (rng() - 0.5) }, () => slope);
    hand = way === 0 === pz > ROUND.z ? -1 : 1;
    speed = 190;
    go("rise");
  };

  const arcAt = (across: number) => ARC.high * (1 - (across / ARC.half) ** 2);
  const slopeAt = (across: number) => Math.atan((-2 * ARC.high * across) / ARC.half ** 2);
  const leapFrom = () => {
    const side = rng() < 0.5 ? 1 : -1;
    const start = -470;
    lay({ x: start * side, y: arcAt(start), z: ARC.z, heading: side > 0 ? 0 : Math.PI }, (behind) => slopeAt(start - behind * 0.8));
    hand = side > 0 ? -1 : 1;
    speed = ARC.speed;
    go("leap");
  };

  const tail = () => (JOINTS - 1) * 4;
  /** Tells the page when the back, the head or the flukes break the surface. */
  const watch = () => {
    const back = spine[4 * 4 + 1] + 0.074 * WHALE_PX > 2;
    if (back && !backUp && shown > 0.5) splashes.push({ kind: "ring", x: spine[16], y: 0, z: spine[18], force: mode === "leap" ? 1.3 : 0.7 });
    if (backUp && !back && mode === "leap") splashes.push({ kind: "drops", x: spine[16], y: 0, z: spine[18], force: 1.2 }, { kind: "ring", x: spine[16], y: 0, z: spine[18], force: 1.4 });
    backUp = back;
    const flukes = spine[tail() + 1] > 14;
    if (tailUp && !flukes) splashes.push({ kind: "ring", x: spine[tail()], y: 0, z: spine[tail() + 2], force: 1.3 }, { kind: "drops", x: spine[tail()], y: 0, z: spine[tail() + 2], force: 1 });
    if (!tailUp && flukes) splashes.push({ kind: "drops", x: spine[tail()], y: spine[tail() + 1], z: spine[tail() + 2], force: 0.7 });
    tailUp = flukes;
  };

  const swim = (dt: number, { light }: WhaleInput) => {
    // Round a circle in water drawn out to the oval's depth, then back to the real one.
    const deep = (z - ROUND.z) * ROUND.flat;
    const out = Math.hypot(x, deep);
    const circle = Math.atan2(deep, x) + hand * (Math.PI / 2 + clamp(((out - ROUND.r) / ROUND.r) * 1.6, -1, 1.2));
    const round = Math.atan2(Math.sin(circle) / ROUND.flat, Math.cos(circle));
    const near = light ? Math.hypot(light.x - x, light.z - z) : 0;
    const drawn = light !== null && near > 60 && out < ROUND.r * 1.5;
    steer(drawn ? Math.atan2(light.z - z, light.x - x) : round, drawn ? 170 : 105, dt);
    // The side that is lit turns up a little.
    const lean = drawn ? 0.34 * Math.sign(Math.sin(turn(heading, Math.atan2(light.z - z, light.x - x))) || 1) : 0;
    roll += (lean + 0.1 * Math.sin(t * 0.31) - roll) * Math.min(1, dt * 0.9);
    pace(drawn ? CRUISE * 1.7 : CRUISE, dt);
    level(DEEP + 14 * Math.sin(t * 0.36), dt);
  };

  const step = (dt: number, input: WhaleInput): Splash[] => {
    splashes = [];
    t += dt;
    since += dt;
    beat = (beat + ((TAU * dt) / BEAT_S) * mix(0.8, 2.4, smooth(CRUISE, 260, speed))) % TAU;
    fins = (fins + (TAU * dt) / (BEAT_S * 1.35)) % TAU;
    if (!input.home && mode !== "dive" && mode !== "away") go("dive");

    if (mode === "swim") {
      swim(dt, input);
      if (goal === null && t > leapAt && input.calm) {
        leapAt = Infinity;
        goal = { x: 0, z: 0, leap: true };
        go("sink");
      }
    } else if (mode === "sink") {
      pitch += (-0.55 - pitch) * Math.min(1, dt * 1.8);
      pace(150, dt);
      if (since > 1 && goal) {
        if (goal.leap) leapFrom();
        else riseAt(goal.x, goal.z);
        breathed = goal.leap || leapt;
        leapt = goal.leap;
        goal = null;
      }
    } else if (mode === "rise") {
      if (y > DEEP - 12) go("swim");
      if (y > DEEP - 40) level(DEEP + 16, dt * 2.5);
      roll *= 1 - Math.min(1, dt);
    } else if (mode === "leap") {
      const across = x * Math.sign(Math.cos(heading));
      if (across < ARC.half * 1.1) pitch = slopeAt(across);
      else level(DEEP - 50, dt * 1.6);
      if (across > ARC.half * 1.2 && spine[tail() + 1] < -20) {
        // Its way has taken it to the edge of the window; it comes up again nearer to the middle.
        goal = { x: Math.sign(x) * 60, z: -40, leap: false };
        go("sink");
      }
    } else if (mode === "dive") {
      // Up once, so that the back arches over the water, then straight down after the falling silk.
      const down = since < 0.45 && y < -8 ? 0.38 : -1.2;
      nod += (clamp((down - pitch) * 3, -1.9, 1.9) - nod) * Math.min(1, dt * 5);
      pitch += nod * dt;
      pace(since < 0.45 ? 170 : 300, dt);
      if (since * 280 > WHALE_PX * 2.1) go("away");
    } else if (input.home) riseAt((rng() < 0.5 ? -1 : 1) * (90 + 120 * rng()), -40 + 90 * rng());

    if (mode !== "away") advance(dt);
    const there = mode === "away" || mode === "sink" ? 0 : 1;
    shown = clamp(shown + (there - shown > 0 ? dt / 0.9 : there === shown ? 0 : -dt / 0.85));
    pose();
    watch();
    if (!breathed && mode === "swim" && y > DEEP - 8) {
      breathed = true;
      splashes.push({ kind: "breath", ...whalePoint(spine, 0.17, 0, 0.045), force: 1 });
    }
    return splashes;
  };

  swimPose(hand * 120, ROUND.z + (ROUND.r / ROUND.flat) * 0.95, hand > 0 ? Math.PI : 0);
  pose();

  return {
    spine,
    get mode() {
      return mode;
    },
    get shown() {
      return shown;
    },
    get beat() {
      return beat;
    },
    get fins() {
      return fins;
    },
    step,
    call(px, pz) {
      if (mode !== "swim" && mode !== "rise") return;
      goal = { x: clamp(px, -340, 340), z: clamp(pz, -330, 90), leap: false };
      go("sink");
    },
    rest(home) {
      goal = null;
      nod = 0;
      breathed = true;
      leapt = false;
      tailUp = false;
      backUp = false;
      roll = 0.12;
      beat = 1.1;
      fins = 0.6;
      shown = home ? 1 : 0;
      hand = -1;
      swimPose(270, -25, 0.16);
      if (!home) mode = "away";
      pose();
    },
  };
}

interface Place {
  x: number;
  y: number;
  z: number;
  /** Px further down than its height tells, because the eye stands higher over the body than over the water. */
  lean?: number;
}

/** A place on the whale: along the body from the nose, to its right and up, in lengths of the body. */
export function whalePoint(spine: Float32Array, s: number, right: number, up: number): Place {
  const f = clamp(s / SPAN) * (JOINTS - 1);
  const i = Math.min(JOINTS - 2, Math.floor(f));
  const at = (j: number, k: number) => spine[j * 4 + k];
  const [ax, ay, az] = [at(i, 0) - at(i + 1, 0), at(i, 1) - at(i + 1, 1), at(i, 2) - at(i + 1, 2)];
  const long = Math.hypot(ax, ay, az) || 1;
  const [tx, ty, tz] = [ax / long, ay / long, az / long];
  // Right of the way it swims, level with the water; up follows from both.
  const flat = Math.hypot(tx, tz) || 1;
  const [rx, rz] = [-tz / flat, tx / flat];
  const [ux, uy, uz] = [-ty * rz, rz * tx - rx * tz, rx * ty];
  const roll = mix(at(i, 3), at(i + 1, 3), f - i);
  const [c, n] = [Math.cos(roll), Math.sin(roll)];
  const [r, u] = [(right * c - up * n) * WHALE_PX, (right * n + up * c) * WHALE_PX];
  const deep = rz * r + uz * u;
  return {
    x: mix(at(i, 0), at(i + 1, 0), f - i) + rx * r + ux * u,
    y: mix(at(i, 1), at(i + 1, 1), f - i) + uy * u,
    z: mix(at(i, 2), at(i + 1, 2), f - i) + deep,
    lean: (LEAN - TILT) * deep,
  };
}

/** Window px of a place, from the middle of the window and the middle of the pool. */
export const seen = ({ x, y, z, lean = 0 }: Place) => {
  const near = 1 + z / FAR;
  return { x: x * near, y: (z * TILT - y * 0.97 + lean) * near };
};
/** The place on the water behind a point of the window. */
export const onWater = (x: number, y: number) => ({ x, z: clamp(y / TILT, -400, 300) });
