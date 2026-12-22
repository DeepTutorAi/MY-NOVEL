// The light of the moon garden (pure): what the hour, the weather and tonight's moon do to moonlight, air, sky and
// stars. All colours are linear light.

import type { NightClock, WeatherTable } from "../world/world-core";
import { clamp, mix, smooth, type Rgb, type Vec3 } from "./garden-core";

export type GardenWeather = "clear" | "mist" | "rain";
/** The garden's weather, picked once a day. */
export const GARDEN_WEATHER: WeatherTable<GardenWeather> = { clear: 5, mist: 3, rain: 2 };

export interface GardenNight {
  moon: Rgb;
  sky: Rgb;
  /** What is left of the day low over the horizon. */
  rim: Rgb;
  /** Direction of the sun as the moon sees it. */
  phase: Vec3;
  /** How bright the moon's disc comes through cloud and mist, 0..1. */
  disc: number;
  /** Lit share of the moon, 0..1. */
  lit: number;
  cloud: number;
  wet: number;
  rain: number;
  stars: number;
  wind: number;
  air: [even: number, mist: number, height: number, far: number];
  /** Lanterns carry more of the picture when the moon is thin. */
  lamps: number;
  exposure: number;
}

const MOON: Rgb = [1.2, 1.42, 1.9];
const SKY: Rgb = [0.0165, 0.021, 0.041];
/** The last of dusk and the first of dawn. */
const DUSK: Rgb = [0.044, 0.028, 0.056];
const DAWN: Rgb = [0.036, 0.046, 0.072];
const DUSK_RIM: Rgb = [0.110, 0.040, 0.046];
const DAWN_RIM: Rgb = [0.080, 0.066, 0.092];
/** The thinnest crescent that is shown: at new moon a sliver stays. */
const SLIVER = 0.055;

const blend = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Head and tail (window heights) of a meteor that starts at x, y, `u` of its way through; its tail grows and dies away. */
export function meteorAt(u: number, x: number, y: number): [x: number, y: number, tailX: number, tailY: number] {
  if (u <= 0 || u >= 1) return [0, 0, 0, 0];
  const tail = Math.sin(Math.PI * u);
  return [x + 0.46 * u, y + 0.17 * u, -0.26 * tail, -0.096 * tail];
}

/** `phase` runs from 0 (new) over 0.5 (full) to 1. */
export function gardenNight(clock: NightClock, weather: GardenWeather, phase: number): GardenNight {
  const { night } = clock;
  const dusk = clamp(1 - night / 0.3, 0, 1);
  const dawn = clamp((night - 0.8) / 0.2, 0, 1);
  const misty = weather === "mist" ? 1 : 0;
  const wet = weather === "rain" ? 1 : 0;
  const shown = clamp(phase, SLIVER, 1 - SLIVER);
  const lit = (1 - Math.cos(shown * 2 * Math.PI)) / 2;
  // A half moon gives far less light than a full one, but the garden must never be black.
  const strength = mix(0.5, 1, smooth(0.1, 0.95, lit)) * (1 - 0.26 * misty) * (1 - 0.5 * wet);
  const sky = blend(blend(SKY, DUSK, dusk), DAWN, dawn);
  const lift = 1 + 0.55 * misty + 0.15 * wet;
  const rim = blend(blend([0, 0, 0], DUSK_RIM, dusk), DAWN_RIM, dawn);
  const veil = 1 - 0.5 * Math.max(misty, wet);
  return {
    moon: [MOON[0] * strength, MOON[1] * strength, MOON[2] * strength],
    sky: [sky[0] * lift, sky[1] * lift, sky[2] * lift],
    rim: [rim[0] * veil, rim[1] * veil, rim[2] * veil],
    phase: [Math.sin(shown * 2 * Math.PI), 0, -Math.cos(shown * 2 * Math.PI)],
    disc: 1 - 0.32 * misty - 0.5 * wet,
    lit,
    cloud: 0.8 + 0.5 * misty + 0.9 * wet,
    wet: wet * 0.9 + 0.12 * misty,
    rain: wet,
    stars: (1 - 0.6 * misty) * (1 - 0.85 * wet) * (1 - 0.7 * Math.max(dusk, dawn)) * mix(1.5, 1, lit),
    wind: 0.8 + 0.7 * wet - 0.35 * misty,
    air: [0.007 + 0.021 * misty + 0.008 * wet, 0.055 + 0.13 * misty + 0.02 * wet, 0.4 + 0.5 * misty, 0.00042 + 0.0012 * misty + 0.0003 * wet],
    lamps: mix(1.3, 1, smooth(0.1, 0.8, lit)) * (1 - 0.1 * dusk),
    exposure: 0.94,
  };
}
