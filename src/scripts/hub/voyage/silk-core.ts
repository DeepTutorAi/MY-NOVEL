// The plan of the silk scene (pure): where on the page every form belongs, how far the silk is between two
// forms, which side of which form speaks for which card, and the light of the night behind it.

import type { NightClock, WeatherTable } from "../world/world-core";
import { clamp, mix, smooth } from "./silk-math";
import { FORM_COUNT, FORM_NAMES, fromBottom, SHORE, type FormLayout } from "./silk-shape";

/** Forms that lie on the page and are gone when it has scrolled on. */
const PAGE_BOUND: ReadonlySet<number> = new Set([1, 4]);

interface Span {
  y: number;
  h: number;
}

export interface PageShape {
  w: number;
  h: number;
  pageHeight: number;
  /** Left and right edge of the cards' column. */
  column: readonly [number, number];
  stage: Span;
  mid: Span;
  /** Rows of cards from the top, and the row of the stories still to come. */
  rows: readonly Span[];
  coming: Span | null;
}

export interface SilkLayout {
  form: FormLayout;
  /** Scroll position every form belongs to. */
  homes: readonly number[];
  /** Between which scroll positions each form turns into the next. */
  turns: readonly (readonly [from: number, to: number])[];
  end: number;
  /** Page y of the pool's middle and of the shore at the end. */
  pool: number;
  shore: number;
}

/** Room every form gets at least, in px of scrolling. */
const LEG_MIN = 120;
/** Px of scrolling a change takes; it lies round the moment when the gap between two rows passes the middle. */
const TURN = 130;
/** Height of the footer's strip. */
const GROUND = 352;

export function layoutSilk(page: PageShape): SilkLayout {
  const { w, h } = page;
  const end = Math.max(1, page.pageHeight - h);
  const middle = ({ y, h: height }: Span) => clamp(y + height / 2 - h / 2, 0, end);
  const stage = Math.max(LEG_MIN, middle(page.stage));
  const mid = middle(page.mid);
  const first = page.rows[0] ? middle(page.rows[0]) : mix(stage, mid, 1 / 3);
  const second = page.rows[1] ? middle(page.rows[1]) : mix(first, mid, 0.5);
  const coming = Math.min(page.coming ? middle(page.coming) : mix(mid, end, 0.5), end - 2.4 * LEG_MIN);
  const homes = [0, stage, first, second, mid, coming, end];
  // Short pages and tall windows bring strips close together; the forms still follow one another.
  for (let i = 1; i < homes.length; i += 1) homes[i] = Math.max(homes[i], homes[i - 1] + Math.min(LEG_MIN, end / 8));
  // A form stands as long as its row fills the middle of the window: changes wait for the gaps between rows.
  const gap = (above: Span | undefined, below: Span | undefined | null, other: number) =>
    above && below ? (above.y + above.h + below.y) / 2 - h / 2 : other;
  const between = (i: number) => (homes[i] + homes[i + 1]) / 2;
  const middles = [
    homes[1] * 0.45,
    gap(page.stage, page.rows[0], between(1)),
    gap(page.rows[0], page.rows[1], between(2)),
    gap(page.rows[1] ?? page.rows[0], page.mid, between(3)),
    gap(page.mid, page.coming, between(4)),
    gap(page.coming ?? page.mid, { y: page.pageHeight - GROUND, h: 0 }, between(5)),
  ];
  const turns: [number, number][] = [];
  middles.forEach((at, i) => {
    // Never outside the homes of its two forms, and never before the change above it is over.
    const from = clamp(at - TURN / 2, i === 0 ? 8 : homes[i] + 12, homes[i + 1] - 12 - Math.min(TURN, (homes[i + 1] - homes[i]) * 0.72));
    turns.push([from, Math.min(from + TURN, homes[i + 1] - 12)]);
  });
  const pool = page.stage.y + page.stage.h / 2 - 8;
  return {
    form: { w, h, gutter: page.column[0], poolTop: pool, pool: pool - homes[1] },
    homes,
    turns,
    end,
    pool,
    shore: end + fromBottom(h, SHORE),
  };
}

/** Two layouts whose forms are the same need no new forms. */
export const sameForms = (a: FormLayout, b: FormLayout) => (Object.keys(a) as (keyof FormLayout)[]).every((key) => Math.abs(a[key] - b[key]) < 1);

/** Where the silk is on its way through the forms: 2.5 is half way from the third to the fourth. */
export function journeyAt(scroll: number, turns: SilkLayout["turns"]): number {
  let i = 0;
  while (i < turns.length - 1 && scroll > turns[i][1]) i += 1;
  const [from, to] = turns[i];
  return i + clamp((scroll - from) / (to - from));
}

export interface Leg {
  a: number;
  b: number;
  t: number;
}
export const legOf = (at: number): Leg => {
  const a = Math.min(FORM_COUNT - 2, Math.max(0, Math.floor(at)));
  return { a, b: a + 1, t: clamp(at - a) };
};

/** Both forms around a place are there; at a form itself that form is enough. */
export const canStand = (at: number, ready: readonly boolean[]) => {
  const { a, b, t } = legOf(at);
  return (t === 1 || ready[a]) && (t === 0 || ready[b]);
};

/** How fast the silk catches up: share of the gap per second, and forms per second at most from one to the next. */
const FOLLOW = 11;
const FOLLOW_MAX = 1.3;

/**
 * One frame of the silk following the reader. Forms still being made hold it at the last finished one on the
 * way, and where that one has scrolled away with the page, at the one before it.
 */
export function followJourney(shown: number, goal: number, ready: readonly boolean[], dt: number, gone: (form: number) => boolean): number {
  let to = goal;
  if (goal > shown) {
    let last = Math.ceil(shown);
    while (last < goal && last + 1 < FORM_COUNT && ready[last + 1]) last += 1;
    if (last < goal) to = PAGE_BOUND.has(last) && gone(last) && ready[last - 1] ? last - 1 : last;
  } else {
    let last = Math.floor(shown);
    while (last > goal && last > 0 && ready[last - 1]) last -= 1;
    if (last > goal) to = PAGE_BOUND.has(last) && gone(last) && ready[last + 1] ? last + 1 : last;
  }
  if (dt === 0) return to;
  const step = (to - shown) * (1 - Math.exp(-FOLLOW * dt));
  // From one form to the next the reader may watch; a jump across the page is not worth waiting for.
  const most = FOLLOW_MAX * Math.max(1, (to - shown) ** 2) * dt;
  return Math.abs(to - shown) < 1e-4 ? to : shown + clamp(step, -most, most);
}

/** Forms in the order the reader will need them from here. */
export function buildOrder(at: number): number[] {
  const { a, b, t } = legOf(at);
  const first = t < 0.5 ? [a, b] : [b, a];
  const rest = FORM_NAMES.map((_, i) => i).filter((i) => i !== a && i !== b);
  return [...first, ...rest.sort((x, y) => Math.abs(x - at) - Math.abs(y - at))];
}

/** For the way from each form to the next: how far strands are pulled back along themselves out of the old form
    and into the new one, how freely they swim, and whether the locks go in order (1) or as they please (0). */
export const TURNS: readonly (readonly [out: number, into: number, swim: number, order: number])[] = [
  [0, 0.75, 0.5, 0.7],
  [0.88, 0.3, 0.45, 1],
  [0, 0.15, 1, 0],
  [0.3, 0.55, 0.75, 0.8],
  [0, 0.1, 1, 0.3],
  [0, 0.72, 0.8, 0.6],
];

/** Share of the page's own speed at which a point of a form scrolls; the same rule as in blend.frag.glsl. */
export function scrollRate(form: number, x: number, y: number, lock: number, { w, h, gutter }: FormLayout, threadLock: number): number {
  if (form === 0) return lock >= threadLock ? 1 : 0.2;
  if (form === 1 || form === 6) return smooth(0, h * 0.42, y);
  if (form === 4) return mix(0.35, 1, smooth(gutter * 0.1, gutter + 70, x) * (1 - smooth(w - gutter - 70, w - gutter * 0.1, x)));
  return 0.12;
}

/** Forms and side of the page that speak for a card. */
export interface Voice {
  forms: readonly number[];
  side: 0 | 1;
}
export function voiceOf(card: { kind: string; x: number; y: number }, middle: number, rows: readonly Span[]): Voice {
  const side = card.x < middle ? 0 : 1;
  if (card.kind === "upcoming") return { forms: [4, 5], side };
  const row = rows.findIndex((span) => card.y >= span.y - 1 && card.y <= span.y + span.h);
  return { forms: [2 + (Math.max(0, row) % 2)], side };
}

/** Ends that a story not begun has not drawn in yet: 0.75 at the start, none once it is read. */
export const looseEnds = (read: number | null, finished: boolean) => (finished ? 0 : 0.75 * (1 - clamp(read ?? 0)));

export type SilkWeather = "clear" | "haze" | "veil" | "storm";
export const SILK_WEATHER: WeatherTable<SilkWeather> = { clear: 6, haze: 2, veil: 2, storm: 1 };

export interface SilkNight {
  stars: number;
  haze: number;
  veil: number;
  /** Colour the hour gives the horizon, linear light. */
  tint: readonly [number, number, number];
}

const TINT = [0.026, 0.013, 0.007] as const;
/** What dusk leaves at the horizon, and what dawn brings. */
const DUSK = [0.040, 0.016, 0.014] as const;
const DAWN = [0.020, 0.024, 0.026] as const;

export function silkNight({ night }: NightClock, weather: SilkWeather): SilkNight {
  const dusk = clamp(1 - night / 0.16);
  const dawn = clamp((night - 0.88) / 0.12);
  const storm = weather === "storm" ? 1 : 0;
  return {
    stars: (1 - 0.45 * Math.max(dusk, dawn)) * (weather === "haze" ? 0.55 : 1) * (1 - 0.4 * storm),
    haze: weather === "haze" ? 0.85 : 0.35 * storm,
    veil: weather === "veil" ? 1 : 0.55 * storm,
    tint: [0, 1, 2].map((i) => mix(mix(TINT[i], DUSK[i], dusk), DAWN[i], dawn)) as unknown as SilkNight["tint"],
  };
}
