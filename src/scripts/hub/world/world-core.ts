// The hub world's own life, shared by every theme (pure): a night clock from the local hour,
// a daily weather pick from a theme's table, and an event director that starts rare scene
// events only while the reader can see them. Themes decide what each phase, weather and event
// looks like; nothing here draws.

import { createRng } from "../../_shared/scene-runtime";
import { fnv1a } from "./geom";
import type { Tier, WindowName } from "./types";

/* ------------------------------------------------------------------ night clock */

/** Parts of the night. Daytime hours keep the evening look: the themes are night places. */
export type NightPhase = "dusk" | "evening" | "late" | "deep" | "predawn";

export interface NightClock {
  phase: NightPhase;
  /** Local hour with fraction, 0..24. */
  hour: number;
  /** How far into the night, 0 at 17:00 to 1 at 06:00; daytime holds 0.2 (evening). */
  night: number;
  /** True between 06:00 and 17:00, when the world shows its evening. */
  daytime: boolean;
}

/** [from hour, night value] knots from 17:00 to 06:00 (hours past midnight as 24+). */
const NIGHT_KNOTS: readonly (readonly [number, number])[] = [
  [17, 0],
  [19, 0.2],
  [22, 0.45],
  [25, 0.7],
  [28, 0.9],
  [30, 1],
];

const PHASE_STARTS: readonly (readonly [number, NightPhase])[] = [
  [17, "dusk"],
  [19, "evening"],
  [22, "late"],
  [25, "deep"],
  [28, "predawn"],
];

/** The night clock for a local hour (0..24, fractions allowed). */
export function nightAt(hour: number): NightClock {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 6 && h < 17) return { phase: "evening", hour: h, night: 0.2, daytime: true };
  const x = h < 6 ? h + 24 : h;
  let night = 1;
  for (let i = 1; i < NIGHT_KNOTS.length; i += 1) {
    const [h0, v0] = NIGHT_KNOTS[i - 1];
    const [h1, v1] = NIGHT_KNOTS[i];
    if (x <= h1) {
      night = v0 + ((x - h0) / (h1 - h0)) * (v1 - v0);
      break;
    }
  }
  let phase: NightPhase = "dusk";
  for (const [from, name] of PHASE_STARTS) if (x >= from) phase = name;
  return { phase, hour: h, night, daytime: false };
}

/** The night clock for a date's local time. */
export function nightClock(date: Date): NightClock {
  return nightAt(date.getHours() + date.getMinutes() / 60);
}

/* ------------------------------------------------------------------ weather */

/** A theme's weather and how often each comes up, as relative weights. */
export type WeatherTable<K extends string> = Readonly<Record<K, number>>;

/** The day's weather for a theme: the same all day, different from day to day. */
export function pickWeather<K extends string>(table: WeatherTable<K>, theme: string, day: string, override?: string | null): K {
  const keys = Object.keys(table) as K[];
  if (override && keys.includes(override as K)) return override as K;
  const total = keys.reduce((sum, key) => sum + Math.max(0, table[key]), 0);
  if (total <= 0) return keys[0];
  let u = createRng(fnv1a(`${theme}:weather:${day}`))() * total;
  for (const key of keys) {
    u -= Math.max(0, table[key]);
    if (u < 0) return key;
  }
  return keys[keys.length - 1];
}

/* ------------------------------------------------------------------ events */

export interface WorldEventDef<K extends string> {
  key: K;
  /** Mean seconds of watchable time between two starts. */
  everyS: number;
  durationS: number;
  /** The window that must be on screen; omitted means the sky, which always is. */
  window?: WindowName;
  /** Night phases it belongs to (default: all). */
  phases?: readonly NightPhase[];
  /** Weathers it belongs to (default: all). */
  weather?: readonly string[];
  /** Big events never overlap one another. */
  big?: boolean;
  /** Skipped at tier 2. */
  heavy?: boolean;
  /** Earliest start, in seconds of scene time (default 12). */
  firstAfterS?: number;
}

export interface ActiveWorldEvent<K extends string> {
  key: K;
  start: number;
  end: number;
}

export interface DirectorEnv {
  /** Whether a window is on screen (the sky always is). */
  visible(window: WindowName): boolean;
  phase: NightPhase;
  weather: string;
  tier: Tier;
}

export interface WorldDirector<K extends string> {
  /** Advances one frame; returns the events that started on it. */
  step(t: number, dt: number, env: DirectorEnv): readonly ActiveWorldEvent<K>[];
  /** Events running at the last step. */
  readonly active: readonly ActiveWorldEvent<K>[];
  /** 0..1 through an active event at time t, or -1 when it is not running. */
  progress(key: K, t: number): number;
  /** Starts an event now if its window is on screen and no big event blocks it (a reader's action). */
  trigger(key: K, t: number, env: DirectorEnv): boolean;
}

export interface DirectorOptions {
  seed: number;
  /** An event key to start as soon as it can (the ?event= parameter, for screenshots). */
  force?: string | null;
}

/** Gaps are exponential around the mean, clamped so nothing comes back at once or never. */
function gap(rng: () => number, mean: number): number {
  const u = Math.min(0.999, rng());
  return Math.min(2.5 * mean, Math.max(0.35 * mean, -Math.log(1 - u) * mean));
}

export function createDirector<K extends string>(defs: readonly WorldEventDef<K>[], options: DirectorOptions): WorldDirector<K> {
  const rng = createRng(options.seed ^ 0x5eed);
  const wait = new Map<K, number>(defs.map((def) => [def.key, (def.firstAfterS ?? 12) + gap(rng, def.everyS)]));
  let forced = options.force ?? null;
  let active: ActiveWorldEvent<K>[] = [];

  const fits = (def: WorldEventDef<K>, env: DirectorEnv) =>
    (def.window === undefined || env.visible(def.window)) &&
    (def.phases === undefined || def.phases.includes(env.phase)) &&
    (def.weather === undefined || def.weather.includes(env.weather)) &&
    !(def.heavy && env.tier === 2);

  const blocked = (def: WorldEventDef<K>) => active.some((run) => run.key === def.key || (def.big && defs.find((d) => d.key === run.key)?.big));

  const begin = (def: WorldEventDef<K>, t: number): ActiveWorldEvent<K> => {
    const run = { key: def.key, start: t, end: t + def.durationS };
    active.push(run);
    wait.set(def.key, gap(rng, def.everyS));
    return run;
  };

  return {
    step(t, dt, env) {
      active = active.filter((run) => run.end > t);
      const started: ActiveWorldEvent<K>[] = [];
      for (const def of defs) {
        if (active.some((run) => run.key === def.key)) continue;
        // A forced event (screenshots) needs only its window on screen, whatever the hour or weather.
        if (forced === def.key) {
          if (t >= 1 && (def.window === undefined || env.visible(def.window))) {
            forced = null;
            started.push(begin(def, t));
          }
          continue;
        }
        if (!fits(def, env)) continue;
        const left = (wait.get(def.key) ?? 0) - dt;
        wait.set(def.key, left);
        if (left <= 0 && !blocked(def)) started.push(begin(def, t));
      }
      return started;
    },
    get active() {
      return active;
    },
    progress(key, t) {
      const run = active.find((item) => item.key === key);
      if (!run || t < run.start || t >= run.end) return -1;
      return (t - run.start) / Math.max(1e-6, run.end - run.start);
    },
    trigger(key, t, env) {
      const def = defs.find((item) => item.key === key);
      if (!def || !fits(def, env) || blocked(def)) return false;
      begin(def, t);
      return true;
    },
  };
}

/* ------------------------------------------------------------------ parameters */

export interface WorldParams {
  /** ?hour=: a local hour to show instead of the real one. */
  hour: number | null;
  /** ?weather=: a weather key to show instead of today's. */
  weather: string | null;
  /** ?event=: an event key to start as soon as it can. */
  event: string | null;
}

export function worldParams(params: URLSearchParams): WorldParams {
  const hourText = params.get("hour");
  const hour = hourText !== null && hourText.trim() !== "" ? Number(hourText) : Number.NaN;
  const word = (name: string) => {
    const value = params.get(name);
    return value && /^[a-z-]{1,32}$/.test(value) ? value : null;
  };
  return { hour: Number.isFinite(hour) && hour >= 0 && hour < 24 ? hour : null, weather: word("weather"), event: word("event") };
}
