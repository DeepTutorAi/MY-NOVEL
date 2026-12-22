// The light of the library (pure): what the hour and the weather beyond the glass do to the moonlight,
// the air under the dome and the sky. All colours are linear light.

import type { NightClock, WeatherTable } from "../world/world-core";
import type { Rgb } from "./hall-core";

export type HallWeather = "clear" | "rain" | "snow";
/** The weather beyond the windows, picked once a day; the same table as the drawn scene. */
export const HALL_WEATHER: WeatherTable<HallWeather> = { clear: 5, rain: 3, snow: 2 };

export interface HallNight {
  moon: Rgb;
  airTop: Rgb;
  airLow: Rgb;
  stars: number;
  cloud: number;
  rain: number;
  snow: number;
}

/** Moonlight and candlelight as the pieces were lit for the approved pictures. */
const MOON: Rgb = [0.353, 0.625, 1.24];
export const CANDLE: Rgb = [0.98, 0.575, 0.25];
const AIR_TOP: Rgb = [0.01, 0.026, 0.085];
const AIR_LOW: Rgb = [0.034, 0.027, 0.036];

export function hallNight(clock: NightClock, weather: HallWeather): HallNight {
  const { night } = clock;
  const dusk = Math.max(0, 1 - night / 0.16);
  const dawn = Math.max(0, (night - 0.88) / 0.12);
  const rain = weather === "rain" ? 1 : 0;
  const snow = weather === "snow" ? 1 : 0;
  const strength = (1 - 0.42 * rain) * (1 - 0.1 * snow) * (1 - 0.15 * dusk);
  return {
    // Dusk leaves a little violet in it, dawn a little grey.
    moon: [MOON[0] * strength * (1 + 0.35 * dusk + 0.2 * dawn), MOON[1] * strength * (1 + 0.1 * dawn), MOON[2] * strength],
    airTop: [AIR_TOP[0] * (1 + 1.2 * dusk + 0.7 * dawn), AIR_TOP[1] * (1 + 0.2 * dusk + 0.5 * dawn), AIR_TOP[2] * (1 + 0.15 * dawn)],
    airLow: AIR_LOW,
    stars: (1 - 0.88 * rain) * (1 - 0.6 * snow) * (1 - 0.6 * Math.max(dusk, dawn)),
    cloud: 0.8 * rain + 0.4 * snow,
    rain,
    snow,
  };
}

