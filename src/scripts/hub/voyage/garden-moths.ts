// The luna moths of the garden (pure): how they fly, and how they come to trust the reader's lantern. Fast movement
// scatters them; stillness brings them, one and then a few, in hesitant loops until they sit down at the light.
// One that has sat down is tame and goes along for the rest of the walk.

import { clamp, mix, placeAt, smooth, type Vec3, type View } from "./garden-core";
import type { MothPose } from "./garden-renderer";

export const MAX_TAME = 7;
/** Speed of the lantern, in window heights per second: below the first it counts as still, above the second it frightens. */
export const CALM = 0.1;
export const FRIGHT = 2.4;
/** How long the lantern must be still before another moth dares to come. */
const INVITE_S = 2.2;
const FIRST_INVITE_S = 0.7;
/** It circles this long before it sits down, and flies this long after a fright. */
const COURT_S = 2.6;
const FLIGHT_S = 1.9;
const UNSETTLED_S = 1.1;
/** They circle this far behind a flame: there their shadows are large and still fall into its light. */
const BEHIND_M = 0.3;
/** Moths farther behind than this, or farther ahead, come back in from the side. */
const NEAR_M = 1.1;
const FAR_M = 11;

type Mode = "wander" | "court" | "sit" | "follow" | "flee" | "errand" | "away";

export interface Haunt {
  at: Vec3;
  /** Radius in which they circle. */
  reach: number;
}

export interface MothSight {
  t: number;
  view: View;
  /** The reader's lantern, null when it is not in the garden. */
  hand: Vec3 | null;
  /** Its speed in window heights per second. */
  speed: number;
  lamps: readonly Haunt[];
  /** Open flowers to rest on. */
  flowers: readonly Vec3[];
}

/** A way somewhere on purpose: to a card, across the moon, past a lantern. */
export interface Errand {
  /** Where to be `u` of the way through; null ends it at once. */
  path(u: number, view: View): Vec3 | null;
  seconds: number;
  /** Wing beats per second on the way; the usual ones when left out. */
  beat?: number;
  /** It hangs upright with its wings spread instead of leaning into its flight. */
  spread?: boolean;
  /** Return true to disappear on arrival, until `release`. */
  done?(): boolean;
}

export interface Moth {
  readonly at: Vec3;
  readonly mode: Mode;
  readonly tame: boolean;
}

interface Self {
  at: Vec3;
  v: Vec3;
  mode: Mode;
  tame: boolean;
  since: number;
  /** Which lamp it circles, or flower it rests on (below 0: none). */
  goal: number;
  flower: number;
  phase: number;
  beat: number;
  amp: number;
  span: number;
  /** Its own turn, height and pace, so that no two do the same. */
  own: number;
  alpha: number;
  facing: Vec3;
  errand: Errand | null;
  from: Vec3;
  seat: number;
}

export interface MothFlock {
  readonly moths: readonly Moth[];
  readonly tame: number;
  step(sight: MothSight, dt: number): void;
  /** Sends up to `count` free moths, tame ones first; returns how many went. */
  send(count: number, errand: (index: number) => Errand): number;
  /** Lets a hidden moth fly on from a place. */
  release(from: Vec3): void;
  /** Everyone near a place takes off. */
  scatter(from: Vec3, reach: number): void;
  poses(): MothPose[];
}

const TAU = Math.PI * 2;
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const between = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const unit = (v: Vec3): Vec3 => {
  const len = Math.hypot(...v) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
};

/** Seats around the lantern, farther out as they fill up; behind its flame, so that their shadows fall into the garden. */
function seatAt(hand: Vec3, seat: number): Vec3 {
  const angle = [2.6, 0.45, 1.6, 3.7, -0.55, 2.05, 1.05][seat % MAX_TAME];
  const r = 0.2 + 0.035 * seat;
  return [hand[0] + Math.cos(angle) * r * 1.15, hand[1] + Math.sin(angle) * r, hand[2] - BEHIND_M - 0.02 * seat];
}

export function createFlock(count: number, rng: () => number): MothFlock {
  const flock: Self[] = Array.from({ length: count }, () => ({
    at: [0, 1.4, 1] as Vec3,
    v: [0, 0, 0] as Vec3,
    mode: "wander" as Mode,
    tame: false,
    since: -99,
    goal: 0,
    flower: -1,
    phase: rng() * TAU,
    beat: 3.6 + rng() * 1.2,
    amp: 1,
    span: 0.17 + rng() * 0.05,
    own: rng(),
    alpha: 0,
    facing: [0, 1, 0] as Vec3,
    errand: null,
    from: [0, 0, 0] as Vec3,
    seat: -1,
  }));
  let stillFor = 0;
  let invitedAt = -99;
  let frightAt = -99;
  let begun = false;
  /** Scene time of the last step, for what is asked of the flock between two steps. */
  let now = 0;

  const turnTo = (m: Self, mode: Mode, t: number) => {
    if (m.mode === mode) return;
    if (m.mode === "sit") m.seat = -1;
    m.mode = mode;
    m.since = t;
  };

  /** Comes into view from beside the picture, or stands ready when the scene begins. */
  const enter = (m: Self, sight: MothSight, atOnce: boolean) => {
    const { view, lamps } = sight;
    const seen = lamps.map((lamp, i) => ({ i, d: view.eye[2] - lamp.at[2] })).filter(({ d }) => d > 1.4 && d < 9.5);
    m.goal = seen.length > 0 ? seen[Math.floor(rng() * seen.length)].i : -1;
    m.flower = -1;
    const side = rng() > 0.5 ? 1 : -1;
    if (atOnce && m.goal >= 0) {
      const a = rng() * TAU;
      const lamp = lamps[m.goal];
      m.at = [lamp.at[0] + Math.cos(a) * lamp.reach, lamp.at[1] + (rng() - 0.3) * 0.5, lamp.at[2] - BEHIND_M];
    } else {
      const d = 2.6 + rng() * 3;
      const across = atOnce ? 0.06 + 0.4 * rng() : 0.5 + 0.12 / view.lens[3];
      m.at = placeAt(view, view.lens[3] * (0.5 + side * across), 0.25 + rng() * 0.45, d);
      m.at[1] = Math.max(0.5, m.at[1]);
    }
    m.v = [-side * 0.5, 0.1, 0];
    m.alpha = atOnce ? 1 : 0;
    turnTo(m, m.tame ? "follow" : "wander", sight.t);
  };

  /** Where a free moth wants to be now. */
  const wish = (m: Self, sight: MothSight): { at: Vec3; pace: number } => {
    const { t, hand, view } = sight;
    const turn = m.own * TAU + t * (0.75 + 0.5 * m.own) * (m.own > 0.5 ? 1 : -1);
    const bob = Math.sin(t * (1.1 + m.own) + m.own * 9);
    if (m.mode === "court" && hand) {
      // Closer, back a little, closer again.
      const age = t - m.since;
      const r = Math.max(0.24, 1.15 * Math.exp(-age * 0.62) + 0.22 * Math.sin(age * 2.3 + m.own * 5) * Math.exp(-age * 0.25) + 0.22);
      return { at: [hand[0] + Math.cos(turn * 1.7) * r * 1.3, hand[1] + Math.sin(turn * 1.7) * r * 0.75 + 0.06, hand[2] - 0.12 + Math.sin(turn * 0.9) * 0.14], pace: 1.5 };
    }
    if (m.mode === "sit" && hand) return { at: seatAt(hand, m.seat), pace: 3 };
    if (m.mode === "follow") {
      const base = hand ?? placeAt(view, view.lens[3] / 2 + (m.own - 0.5) * view.lens[3] * 0.86, 0.34 + 0.3 * m.own, 3 + 1.4 * m.own);
      const r = hand ? 0.3 + 0.24 * m.own : 0.45;
      return { at: [base[0] + Math.cos(turn * 1.3) * r * 1.25, base[1] + Math.sin(turn * 1.3) * r * 0.8 + 0.08 * bob, base[2] + 0.12 * Math.sin(turn)], pace: 2.2 };
    }
    const flower = sight.flowers[m.flower];
    if (flower) return { at: [flower[0], flower[1] + 0.03, flower[2] + 0.04], pace: 1.3 };
    const lamp = sight.lamps[m.goal];
    if (lamp) {
      const r = lamp.reach * (0.7 + 0.5 * Math.sin(t * 0.37 + m.own * 11));
      return { at: [lamp.at[0] + Math.cos(turn) * r, lamp.at[1] + 0.05 + 0.24 * bob, lamp.at[2] - BEHIND_M + Math.sin(turn) * 0.08], pace: 1.25 };
    }
    const d = 3.2 + 3 * m.own;
    const at = placeAt(view, view.lens[3] * (0.5 + 0.42 * Math.sin(t * 0.21 + m.own * 12)), view.lens[2] - 0.12 - 0.13 * m.own + 0.06 * bob, d);
    return { at, pace: 1 };
  };

  const steer = (m: Self, sight: MothSight, dt: number) => {
    const { t } = sight;
    const seated = m.mode === "sit" && t - m.since > 0.5;
    const resting = m.flower >= 0 && sight.flowers[m.flower] !== undefined && between(m.at, sight.flowers[m.flower]) < 0.09;
    if (m.errand) {
      const u = clamp((t - m.since) / m.errand.seconds, 0, 1);
      const to = m.errand.path(u, sight.view);
      if (!to || u >= 1) {
        const hide = to !== null && (m.errand.done?.() ?? false);
        m.errand = null;
        if (hide) m.alpha = 0;
        turnTo(m, hide ? "away" : m.tame ? "follow" : "wander", t);
        return;
      }
      const start = smooth(0, 0.3, u);
      const next: Vec3 = [mix(m.from[0], to[0], start), mix(m.from[1], to[1], start), mix(m.from[2], to[2], start)];
      const flutter = 0.02 * Math.sin(m.phase);
      m.v = dt > 0 ? [(next[0] - m.at[0]) / dt, (next[1] - m.at[1]) / dt, (next[2] - m.at[2]) / dt] : m.v;
      m.at = [next[0], next[1] + flutter * (1 - u), next[2]];
      m.amp += ((m.errand.spread ? 0.4 : 1) - m.amp) * Math.min(1, dt * 5);
      return;
    }
    const { at, pace } = wish(m, sight);
    const away: Vec3 = [at[0] - m.at[0], at[1] - m.at[1], at[2] - m.at[2]];
    const far = Math.hypot(...away);
    if (seated) {
      // It holds on to the rim: the lantern carries it.
      const hold = Math.min(1, dt * 14);
      m.at = add(m.at, away, hold);
      m.v = [0, 0, 0];
    } else {
      const top = pace * (0.45 + 0.9 * m.own * 0.4) * (m.mode === "flee" ? 2.6 : 1) + Math.min(3.5, far * 0.9);
      const want = m.mode === "flee" ? m.v : (unit(away).map((c) => c * Math.min(top, far * 2.6)) as Vec3);
      const pull = m.mode === "flee" ? 0.4 : 3.4;
      const k = Math.min(1, dt * pull);
      m.v = [mix(m.v[0], want[0], k), mix(m.v[1], want[1], k), mix(m.v[2], want[2], k)];
      // Each beat lifts it and lets it sink again; between beats it drifts off its line.
      const lift = Math.cos(m.phase) * 0.34 * m.amp;
      const stray = Math.sin(t * 2.7 + m.own * 31) * 0.22 + Math.sin(t * 6.1 + m.own * 17) * 0.1;
      const loose = clamp(far * 2.2, 0.12, 1);
      m.at = [m.at[0] + (m.v[0] + stray * loose) * dt, Math.max(0.12, m.at[1] + (m.v[1] + lift * loose) * dt), m.at[2] + m.v[2] * dt];
    }
    const calm = seated || resting;
    m.amp += ((calm ? 0 : 1) - m.amp) * Math.min(1, dt * (calm ? 2.2 : 6));
  };

  return {
    moths: flock,
    get tame() {
      return flock.filter((m) => m.tame).length;
    },

    step(sight, dt) {
      const { t, hand, speed, view } = sight;
      now = t;
      if (!begun) {
        begun = true;
        flock.forEach((m) => enter(m, sight, true));
      }
      stillFor = hand && speed < CALM ? stillFor + dt : 0;
      const fright = hand !== null && speed > FRIGHT;
      if (fright) frightAt = t;

      // A moth takes notice of the lantern by itself, soon after it is there; more come only while it is still.
      const courting = flock.some((m) => m.mode === "court");
      const tame = flock.filter((m) => m.tame).length;
      const first = tame === 0 && t - invitedAt > 5;
      const patience = first ? FIRST_INVITE_S : INVITE_S;
      const ready = first ? speed < FRIGHT * 0.4 : stillFor > patience;
      if (hand && !courting && tame < MAX_TAME && ready && t - invitedAt > patience && t - frightAt > FLIGHT_S) {
        const free = flock.filter((m) => !m.tame && m.mode === "wander" && m.alpha > 0.2).sort((a, b) => between(a.at, hand) - between(b.at, hand))[0];
        if (free) {
          invitedAt = t;
          free.flower = -1;
          turnTo(free, "court", t);
        }
      }

      for (const m of flock) {
        if (m.mode === "away") continue;
        const age = t - m.since;
        const near = hand ? between(m.at, hand) : Infinity;
        if (!m.errand) {
          if (fright && near < 1.7 && m.mode !== "flee" && !(m.tame && m.mode === "follow")) {
            // A burst: up and outwards, each in its own direction; tame ones only let go for a moment.
            const out = unit([m.at[0] - (hand as Vec3)[0] + (m.own - 0.5) * 0.5, m.at[1] - (hand as Vec3)[1] + 0.35, m.at[2] - (hand as Vec3)[2] - 0.2]);
            m.v = [out[0] * 2.2, out[1] * 1.8, out[2] * 1.2];
            turnTo(m, m.tame ? "follow" : "flee", t);
          } else if (m.mode === "flee" && age > FLIGHT_S) turnTo(m, "wander", t);
          else if (m.mode === "court" && (!hand || (speed > FRIGHT * 0.55 && age > 0.4))) turnTo(m, "wander", t);
          else if (m.mode === "court" && age > COURT_S && stillFor > 0.8 && near < 0.75) {
            m.tame = true;
            m.seat = [...Array(MAX_TAME).keys()].find((seat) => !flock.some((other) => other.seat === seat)) ?? 0;
            turnTo(m, "sit", t);
          } else if (m.mode === "sit" && (!hand || speed > CALM * 3.5)) turnTo(m, "follow", t);
          else if (m.mode === "follow" && hand && stillFor > 0.7 + 0.5 * m.own && t - frightAt > UNSETTLED_S && near < 1) {
            m.seat = [...Array(MAX_TAME).keys()].find((seat) => !flock.some((other) => other.seat === seat)) ?? 0;
            turnTo(m, "sit", t);
          } else if (m.mode === "wander" && age > 7 + 9 * m.own) {
            // It changes its mind: another lamp, or a flower that is open.
            m.since = t;
            const near2 = sight.flowers.map((f, i) => ({ i, d: view.eye[2] - f[2] })).filter(({ d }) => d > 1.6 && d < 8);
            m.flower = m.flower < 0 && near2.length > 0 && rng() < 0.5 ? near2[Math.floor(rng() * near2.length)].i : -1;
            if (m.flower < 0 && sight.lamps.length > 0) m.goal = Math.floor(rng() * sight.lamps.length);
          }
        }
        if (m.goal >= sight.lamps.length) m.goal = -1;
        const ahead = view.eye[2] - m.at[2];
        if (!m.errand && (ahead < NEAR_M || ahead > FAR_M)) {
          // In a still picture nobody can fly in: they are simply there.
          if (dt === 0) enter(m, sight, true);
          m.alpha -= dt * 4;
          if (m.alpha <= 0) enter(m, sight, false);
        } else m.alpha = Math.min(1, m.alpha + dt * 2.5);
        steer(m, sight, dt);
        const resting = !m.errand && m.amp < 0.4;
        m.phase = (m.phase + dt * TAU * (resting ? 0.32 : (m.errand?.beat ?? m.beat * (m.mode === "flee" ? 1.7 : 1)))) % (TAU * 64);
        // It looks where it flies, always with its back a little towards the reader so that the wings are seen.
        const speedNow = Math.hypot(...m.v);
        const tilt = m.errand?.spread ? [m.v[0] * 0.25, 1, 0] : m.mode === "sit" || resting ? [Math.sin(m.own * 40) * 0.6, 1, 0.1] : [m.v[0], m.v[1] * 0.6 + 0.35 + 0.25 * speedNow, m.v[2] * 0.25];
        const k = Math.min(1, dt * 3.2);
        const to = unit(tilt as Vec3);
        m.facing = unit([mix(m.facing[0], to[0], k), mix(m.facing[1], to[1], k), mix(m.facing[2], to[2], k)]);
      }
    },

    send(count, errand) {
      const free = flock.filter((m) => !m.errand && m.mode !== "away" && m.alpha > 0.1).sort((a, b) => Number(b.tame) - Number(a.tame));
      const going = free.slice(0, count);
      going.forEach((m, i) => {
        m.errand = errand(i);
        m.from = [...m.at];
        m.mode = "errand";
        m.flower = -1;
        m.seat = -1;
        m.since = now;
      });
      return going.length;
    },

    release(from) {
      const m = flock.find((entry) => entry.mode === "away");
      if (!m) return;
      m.at = [...from];
      m.v = [(m.own - 0.5) * 0.8, 0.7, -0.2];
      m.alpha = 0.6;
      m.mode = m.tame ? "follow" : "flee";
      m.since = now;
    },

    scatter(from, reach) {
      for (const m of flock) {
        if (m.errand || m.mode === "away" || between(m.at, from) > reach) continue;
        const out = unit([m.at[0] - from[0] + (m.own - 0.5) * 0.4, m.at[1] - from[1] + 0.3, m.at[2] - from[2]]);
        m.v = [out[0] * 2, out[1] * 1.7, out[2]];
        m.flower = -1;
        turnTo(m, m.tame ? "follow" : "flee", now);
      }
    },

    poses() {
      return flock.map((m) => {
        const beat = Math.sin(m.phase);
        const flight = m.amp;
        // Down fast, up slowly; at rest the wings open and close like breathing.
        const stroke = beat + 0.22 * Math.sin(2 * m.phase);
        const fore = mix(0.34 + 0.3 * (0.5 + 0.5 * beat), 0.22 + 0.82 * stroke, flight);
        const hind = mix(0.24 + 0.24 * (0.5 + 0.5 * Math.sin(m.phase - 0.3)), 0.14 + 0.66 * (Math.sin(m.phase - 0.55) + 0.18 * Math.sin(2 * m.phase - 1)), flight);
        const bank = clamp(-m.v[0] * 0.22, -0.45, 0.45);
        const up = unit([bank + 0.12 * Math.sin(m.own * 20), 0.34, 0.92]);
        return {
          at: m.at,
          span: m.span,
          facing: m.facing,
          up,
          fore,
          hind,
          bend: mix(0.16, -0.42 * Math.cos(m.phase), flight),
          sweep: mix(0.02, 0.14, flight),
          wave: m.phase * 0.5 + m.own * 7,
          alpha: m.mode === "away" ? 0 : clamp(m.alpha, 0, 1),
        };
      });
    },
  };
}
