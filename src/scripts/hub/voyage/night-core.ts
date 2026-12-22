// The light of the canal (pure): what the hour, the weather and the place on the journey do to
// moon, air, mist and water. All colours are linear light.

import type { NightClock, WeatherTable } from "../world/world-core";

export type CanalWeather = "clear" | "mist" | "shower";
/** The canal's weather, picked once a day. */
export const CANAL_WEATHER: WeatherTable<CanalWeather> = { clear: 5, mist: 3, shower: 2 };

type Rgb3 = [number, number, number];

export interface NightLight {
  /** Azimuth from -z (positive right) and height of the moon, in radians. */
  moonAzimuth: number;
  moonHeight: number;
  moon: Rgb3;
  airLow: Rgb3;
  airHigh: Rgb3;
  mist: [low: number, falloff: number, even: number, sheets: number];
  chop: number;
  wind: number;
  stars: number;
  cloud: number;
  /** Strength of falling rain, 0..1. */
  rain: number;
  shafts: number;
}

export function mixRgb(a: readonly number[], b: readonly number[], t: number): Rgb3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** "#rrggbb" to linear light, or null when it is not a colour of that form. */
export function linearOf(hex: string): Rgb3 | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const n = Number.parseInt(match[1], 16);
  const channel = (value: number) => {
    const s = value / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [channel(n >> 16), channel((n >> 8) & 255), channel(n & 255)];
}

const HIGH: Rgb3 = [0.0017, 0.0036, 0.0115];
const LOW: Rgb3 = [0.0175, 0.037, 0.053];
/** The last of dusk and the first of dawn, both only near the horizon. */
const DUSK_LOW: Rgb3 = [0.034, 0.03, 0.05];
const DAWN_LOW: Rgb3 = [0.028, 0.048, 0.062];
const MOON: Rgb3 = [0.62, 0.8, 1];

/** `open` is how far the canal has opened at the landing, 0..1. */
export function nightLight(clock: NightClock, weather: CanalWeather, open: number): NightLight {
  const { night } = clock;
  const dusk = Math.max(0, 1 - night / 0.16);
  const dawn = Math.max(0, (night - 0.88) / 0.12);
  const misty = weather === "mist" ? 1 : 0;
  const wet = weather === "shower" ? 1 : 0;
  const strength = 0.92 * (1 - 0.3 * misty) * (1 - 0.45 * wet);
  const low = mixRgb(mixRgb(LOW, DUSK_LOW, dusk), DAWN_LOW, dawn);
  return {
    moonAzimuth: -0.3 + 0.12 * night,
    // It climbs until the small hours and comes down before dawn, always inside the frame.
    moonHeight: 0.2 + 0.085 * Math.sin(Math.PI * Math.min(1, 0.18 + night * 0.72)),
    moon: [MOON[0] * strength, MOON[1] * strength, MOON[2] * strength],
    airLow: [low[0] * (1 + 0.35 * misty), low[1] * (1 + 0.35 * misty), low[2] * (1 + 0.3 * misty)],
    airHigh: mixRgb(HIGH, [0.004, 0.0072, 0.0155], Math.max(dusk, dawn, 0.6 * wet)),
    mist: [0.034 + 0.05 * misty + 0.01 * wet - 0.012 * open, 0.42 - 0.2 * misty, 0.0062 + 0.009 * misty + 0.003 * wet - 0.003 * open, 0.62 + 0.25 * misty],
    chop: 0.085 + 0.03 * wet - 0.015 * misty,
    wind: 1 + 0.8 * wet,
    stars: (1 - 0.55 * misty) * (1 - 0.8 * wet) * (1 - 0.7 * Math.max(dusk, dawn)),
    cloud: 0.55 + 0.45 * wet - 0.2 * misty,
    rain: wet,
    shafts: 0.05 + 0.035 * misty,
  };
}
