// The day that passes on the way down the glass lift (pure): one row per stop, dawn at the top of the page
// and night at its foot, everything between interpolated; and what the weather does to it. Colours are
// linear light.

import type { WeatherTable } from "../world/world-core";

export type Rgb = readonly [number, number, number];
type Quad = readonly [number, number, number, number];

export type TowerWeather = "clear" | "cloud-sea" | "haze" | "rain";
/** The weather of the city, picked once a day: the drawn scene's three, and rain. */
export const TOWER_WEATHER: WeatherTable<TowerWeather> = { clear: 5, "cloud-sea": 2, haze: 2, rain: 2 };

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** "#rrggbb" as linear light, times a strength; black for anything else. */
export function hex(text: string, k = 1): Rgb {
  if (!/^#[0-9a-f]{6}$/i.test(text)) return [0, 0, 0];
  return [linear(parseInt(text.slice(1, 3), 16) / 255) * k, linear(parseInt(text.slice(3, 5), 16) / 255) * k, linear(parseInt(text.slice(5, 7), 16) / 255) * k];
}

export interface Day {
  /** Height of the reader's eye over the plaza, in metres. */
  eye: number;
  /** The sun, in degrees: to the right of straight ahead, and over the horizon. */
  sunAz: number;
  sunEl: number;
  /** Direct light on a surface that faces the sun. */
  sun: Rgb;
  /** The sky from overhead to the horizon, without its coloured bands. */
  zenith: Rgb;
  middle: Rgb;
  horizon: Rgb;
  /** Two bands of colour under the sun: a thin one on the horizon and a wider one over it. */
  low: Rgb;
  high: Rgb;
  /** The halo round the sun, and how wide it spreads (0 a clear dawn, 1 a hazy evening). */
  glow: Rgb;
  spread: number;
  haze: Rgb;
  hazeSun: Rgb;
  /** Light of the whole dome on a level surface. */
  dome: Rgb;
  /** Haze: density at the ground, its scale height, more of it close to the ground, density inside the cloud deck. */
  fog: Quad;
  /** Stars, share of the windows lit, strength of the lamps, glow of the city on the air. */
  night: Quad;
  /** Sunbeams through the gaps of the clouds, flashes on the glass, breath on the lift's pane, water on it. */
  play: Quad;
}

type Row = Day & { at: number };
/** Places of the scene windows on the ride, each in the middle of the reader's window. */
const STAGE_AT = 0.053;
const MID_AT = 0.68;

const H = hex;
const ROWS: readonly Row[] = [
  // Dawn: cool and quiet, one thin line of colour.
  {
    at: 0, eye: 1150, sunAz: 6.3, sunEl: 0.8, sun: H("#ffc8ae", 0.66), zenith: H("#050f2b"), middle: H("#0d3350"), horizon: H("#2f6a84", 0.8), low: H("#ffe08c", 0.56), high: H("#f295a2", 0.62),
    glow: H("#ffdca0", 0.42), spread: 0, haze: H("#17384f"), hazeSun: H("#c79c92", 0.22), dome: H("#33719f", 0.6), fog: [0.00012, 420, 0, 0.012], night: [0.42, 0.14, 0.42, 0], play: [0, 0.4, 0.5, 0.1],
  },
  {
    at: STAGE_AT, eye: 1096, sunAz: 6.7, sunEl: 1.9, sun: H("#ffccb2", 0.72), zenith: H("#07163b"), middle: H("#124462"), horizon: H("#3b7892", 0.8), low: H("#ffe398", 0.56), high: H("#f19da8", 0.58),
    glow: H("#ffe0ac", 0.42), spread: 0.05, haze: H("#1d445e"), hazeSun: H("#cfa598", 0.24), dome: H("#3c7dae", 0.6), fog: [0.00013, 420, 0, 0.012], night: [0.18, 0.1, 0.4, 0], play: [0, 0.4, 0.5, 0.1],
  },
  // Through the clouds.
  {
    at: 0.16, eye: 930, sunAz: -64, sunEl: 24, sun: H("#ffe2b8", 0.7), zenith: H("#0b2146"), middle: H("#1a4260"), horizon: H("#2f5a72", 0.72), low: H("#d9d2b4", 0.12), high: H("#a8b4b8", 0.05),
    glow: H("#fff2dc", 0.16), spread: 0.6, haze: H("#23455c"), hazeSun: H("#b8a884", 0.2), dome: H("#467498", 0.36), fog: [0.0003, 420, 0, 0.0075], night: [0, 0.03, 0.3, 0], play: [0.2, 1, 1.25, 1],
  },
  // Late in the afternoon: deep blue above, a low sun that rakes one side of every tower.
  {
    at: 0.29, eye: 705, sunAz: -74, sunEl: 15, sun: H("#ffc884", 2.7), zenith: H("#0b2147"), middle: H("#1d4474"), horizon: H("#80859c", 0.36), low: H("#ffcd94", 0.28), high: H("#e4a08a", 0.12),
    glow: H("#ffdca0", 0.4), spread: 0.8, haze: H("#263c60"), hazeSun: H("#eaac7c", 0.32), dome: H("#3f69a8", 0.4), fog: [0.0011, 330, 0, 0.0075], night: [0, 0.05, 0.45, 0], play: [0.8, 1.7, 0.95, 0.8],
  },
  // Long light from the side.
  {
    at: 0.48, eye: 478, sunAz: -50, sunEl: 9, sun: H("#ffb865", 3.1), zenith: H("#0d214e"), middle: H("#2a3f6a"), horizon: H("#a87860", 0.44), low: H("#ffb055", 0.55), high: H("#ec8c5c", 0.22),
    glow: H("#ffd594", 0.7), spread: 1, haze: H("#323753"), hazeSun: H("#ee9f5c", 0.5), dome: H("#486094", 0.38), fog: [0.0007, 270, 0, 0], night: [0, 0.06, 0.6, 0], play: [0.25, 2, 0.8, 0.4],
  },
  // Evening: amber and burnt orange at the sun, crimson, then violet.
  {
    at: MID_AT, eye: 396, sunAz: -5.6, sunEl: 1.7, sun: H("#ff8a3c", 2.1), zenith: H("#0b0f33"), middle: H("#231c52"), horizon: H("#5a2456", 0.9), low: H("#ff9228", 0.62), high: H("#e0382e", 0.34),
    glow: H("#ff9a40", 0.62), spread: 1, haze: H("#34193f"), hazeSun: H("#ee6a2c", 0.5), dome: H("#4a3f80", 0.46), fog: [0.00046, 240, 0, 0], night: [0.06, 0.2, 1, 0.02], play: [0, 1.4, 0.9, 0.3],
  },
  // The blue hour.
  {
    at: 0.83, eye: 270, sunAz: 2, sunEl: -5, sun: H("#4a5a90", 0.1), zenith: H("#071230"), middle: H("#10285a"), horizon: H("#2f3e78"), low: H("#c8604c", 0.2), high: H("#6a3a7c", 0.18),
    glow: H("#ff8a60", 0.05), spread: 1, haze: H("#1b2450"), hazeSun: H("#7c4660", 0.18), dome: H("#28407e", 0.5), fog: [0.00046, 220, 0.0004, 0], night: [0.55, 0.32, 0.8, 0.03], play: [0, 0, 1, 0.3],
  },
  // Night at the plaza.
  {
    at: 1, eye: 3.2, sunAz: 6, sunEl: -14, sun: H("#7f9ad0", 0.05), zenith: H("#040a1e"), middle: H("#0a1638"), horizon: H("#14264e"), low: H("#203a6a", 0.06), high: H("#203a6a", 0.05),
    glow: [0, 0, 0], spread: 1, haze: H("#192a5a"), hazeSun: H("#203058", 0.1), dome: H("#1c2f60", 0.42), fog: [0.00062, 230, 0.0012, 0], night: [1, 0.33, 0.85, 0.05], play: [0, 0, 1, 0.3],
  },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const three = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const four = (a: Quad, b: Quad, t: number): Quad => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** The hour at a place of the ride (0 the top, 1 the plaza) in clear weather. */
export function dayAt(ride: number): Day {
  const x = Number.isFinite(ride) ? clamp01(ride) : 0;
  let i = 0;
  while (i < ROWS.length - 2 && ROWS[i + 1].at < x) i += 1;
  const [a, b] = [ROWS[i], ROWS[i + 1]];
  const u = (x - a.at) / (b.at - a.at);
  const t = u * u * (3 - 2 * u);
  return {
    // The lift never stands still between two stops, so its height follows the ride itself.
    eye: lerp(a.eye, b.eye, u),
    sunAz: lerp(a.sunAz, b.sunAz, t),
    sunEl: lerp(a.sunEl, b.sunEl, t),
    sun: three(a.sun, b.sun, t),
    zenith: three(a.zenith, b.zenith, t),
    middle: three(a.middle, b.middle, t),
    horizon: three(a.horizon, b.horizon, t),
    low: three(a.low, b.low, t),
    high: three(a.high, b.high, t),
    glow: three(a.glow, b.glow, t),
    spread: lerp(a.spread, b.spread, t),
    haze: three(a.haze, b.haze, t),
    hazeSun: three(a.hazeSun, b.hazeSun, t),
    dome: three(a.dome, b.dome, t),
    fog: four(a.fog, b.fog, t),
    night: four(a.night, b.night, t),
    play: four(a.play, b.play, t),
  };
}

const times = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
/** A colour drained by a share and dimmed: what cloud does to it. */
const grey = (c: Rgb, share: number, k: number): Rgb => {
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  return [lerp(c[0], l, share) * k, lerp(c[1], l, share) * k, lerp(c[2], l, share) * k];
};

/** The same hour under today's weather; `rain` runs from 0 to 1 while a shower passes. */
export function weathered(day: Day, weather: TowerWeather, rain = 1): Day {
  if (weather === "clear") return day;
  if (weather === "cloud-sea") {
    return { ...day, sun: times(day.sun, 0.88), fog: [day.fog[0] * 1.2, day.fog[1] * 0.8, day.fog[2] + 0.0004, day.fog[3]], night: [day.night[0] * 0.8, day.night[1], day.night[2], day.night[3] * 1.4] };
  }
  if (weather === "haze") {
    return { ...day, sun: times(day.sun, 0.72), glow: times(day.glow, 0.8), fog: [day.fog[0] * 1.9, day.fog[1] * 1.15, day.fog[2] * 1.4, day.fog[3]], night: [day.night[0] * 0.45, day.night[1], day.night[2], day.night[3] * 1.5] };
  }
  const k = 0.4 + 0.6 * clamp01(rain);
  return {
    ...day,
    sun: times(day.sun, 1 - 0.62 * k),
    glow: times(day.glow, 1 - 0.7 * k),
    low: grey(day.low, 0.5 * k, 1 - 0.5 * k),
    high: grey(day.high, 0.5 * k, 1 - 0.4 * k),
    zenith: grey(day.zenith, 0.35 * k, 1 - 0.1 * k),
    middle: grey(day.middle, 0.45 * k, 1 - 0.16 * k),
    horizon: grey(day.horizon, 0.55 * k, 1 - 0.15 * k),
    haze: grey(day.haze, 0.45 * k, 1 - 0.1 * k),
    hazeSun: grey(day.hazeSun, 0.4 * k, 1 - 0.6 * k),
    fog: [day.fog[0] * (1 + 0.8 * k), day.fog[1], day.fog[2] * (1 + 0.6 * k), day.fog[3]],
    night: [day.night[0] * (1 - 0.92 * k), Math.min(0.6, day.night[1] + 0.06 * k), day.night[2] * 1.05, day.night[3] * (1 + k)],
    play: [day.play[0] * (1 - 0.6 * k), day.play[1] * (1 - 0.8 * k), day.play[2] * 1.15, 1 + 2 * k],
  };
}

/** Unit vector towards the sun: x to the right, y up, the reader looks along -z. */
export function sunDir(day: Pick<Day, "sunAz" | "sunEl">): Rgb {
  const a = (day.sunAz * Math.PI) / 180;
  const e = (day.sunEl * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)];
}

/* ------------------------------------------------------------------ the page and the ride */

export interface PageStops {
  /** Scroll positions with the first and the second scene window in the middle of the reader's window, and the end of the page. */
  stage: number;
  mid: number;
  end: number;
}

/** Where the lift is when the page has scrolled this far: the stops of the page meet the stops of the day. */
export function rideAt(scroll: number, { stage, mid, end }: PageStops): number {
  if (!(end > 0)) return 0;
  const knots: [number, number][] = [[0, 0]];
  if (stage > 1 && stage < end) knots.push([stage, STAGE_AT]);
  if (mid > knots[knots.length - 1][0] + 1 && mid < end - 1) knots.push([mid, MID_AT]);
  knots.push([end, 1]);
  const x = Math.min(end, Math.max(0, scroll));
  for (let i = 1; i < knots.length; i += 1) {
    const [x0, y0] = knots[i - 1];
    const [x1, y1] = knots[i];
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return 1;
}

export interface Horizons {
  /** Heights of the horizon in the reader's window, from its top, in px. */
  top: number;
  stage: number;
  mid: number;
  ground: number;
  height: number;
}

/** Where the horizon lies on the window at a place of the ride. */
export function horizonAt(ride: number, h: Horizons): number {
  const knots: readonly (readonly [number, number])[] = [
    [0, h.top], [STAGE_AT, h.stage], [0.16, h.height * 0.42], [0.29, h.height * 0.46], [0.48, lerp(h.height * 0.5, h.mid, 0.25)], [MID_AT, h.mid], [0.83, lerp(h.mid, h.ground, 0.36)], [1, h.ground],
  ];
  const x = clamp01(ride);
  let i = 0;
  while (i < knots.length - 2 && knots[i + 1][0] < x) i += 1;
  const u = (x - knots[i][0]) / (knots[i + 1][0] - knots[i][0]);
  return lerp(knots[i][1], knots[i + 1][1], u * u * (3 - 2 * u));
}
