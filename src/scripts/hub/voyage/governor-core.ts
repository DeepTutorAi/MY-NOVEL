// Quality governor for GPU scenes. Draw time on the main thread says nothing about the GPU, so it
// judges by the interval between frames. It measures before the reader sees the scene, jumps
// straight to the step that fits, and is slow to change its mind afterwards. A paced interval
// cannot show headroom, and a GPU that was idle starts at a low clock, so climbing goes by the
// GPU's own time where the browser offers it. Pure.

export interface QualityStep {
  tier: "full" | "light" | "poster";
  /** Render scale of the scene targets against the canvas. */
  scale: number;
  /** Time a frame may take, in ms: 60 a second, or a steady 30. */
  budget: number;
}

/** From best to the still image. */
export const QUALITY_STEPS: readonly QualityStep[] = [
  { tier: "full", scale: 1, budget: 1000 / 60 },
  { tier: "full", scale: 0.8, budget: 1000 / 60 },
  { tier: "full", scale: 0.66, budget: 1000 / 60 },
  { tier: "light", scale: 0.6, budget: 1000 / 30 },
  { tier: "light", scale: 0.48, budget: 1000 / 30 },
  { tier: "poster", scale: 0, budget: Infinity },
];
export const LAST_LIVE = QUALITY_STEPS.length - 2;

/** A frame is due this far into its budget: a fast screen draws on every second to fifth tick, evenly. */
export const DUE = 0.78;
/** Frames in one judgement. */
export const WINDOW = 24;
/** Frames ignored after a start or a change: uploads and reallocation are not the steady cost. */
export const SETTLE_FRAMES = 10;
/** How far over its budget a window may be: its median before the scene is shown, then its 80th percentile.
    Screens of 85 and 90 Hz can only offer 1.41 and 1.33 times the first budget; a frame missed at 120 Hz is 1.5. */
export const TOLERANCE = 1.45;
/** The last live step gives way to the still image only when it is this far over. */
export const HOPELESS = 1.9;
/** Slow windows in a row that change the step once the reader is watching. */
export const PATIENCE = 3;
/** A better step is taken when its expected GPU time stays under this share of its budget... */
export const HEADROOM = 0.6;
/** ...for this many measurements in a row. */
export const GAUGES = 4;
/** Without GPU timing, smooth running this long earns one try at the step above. */
export const RETRY_MS = 30000;
/** Longer gaps are pauses, not slow frames. */
const PAUSE_MS = 600;
/** Share of a frame's cost that does not shrink with the render scale. */
const FIXED_COST = 0.2;
/** Cost of the light tier against the full one at the same scale. */
const LIGHT_COST = 0.7;

export interface FrameGovernor {
  readonly step: number;
  /** True once a window has passed at the present step: the picture may be shown. */
  readonly settled: boolean;
  /** Feeds one frame interval; returns true when the step changed. */
  sample(intervalMs: number): boolean;
  /** Feeds one GPU frame time; returns true when it earned a better step. */
  gauge(gpuMs: number): boolean;
  /** Ignores the next frames (after a resize or a pause). */
  settle(): void;
}

export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

const cost = (step: QualityStep) => (FIXED_COST + (1 - FIXED_COST) * step.scale ** 2) * (step.tier === "light" ? LIGHT_COST : 1);
/** What a frame of `ms` at one step should take at another. */
const expected = (ms: number, from: number, to: number) => (ms * cost(QUALITY_STEPS[to])) / cost(QUALITY_STEPS[from]);

/** The first step below `from` whose expected frame time fits its budget. */
export function stepFor(from: number, intervalMs: number): number {
  for (let k = from + 1; k <= LAST_LIVE; k += 1) {
    if (expected(intervalMs, from, k) <= QUALITY_STEPS[k].budget) return k;
  }
  return Math.max(from, LAST_LIVE);
}

export function createFrameGovernor(start = 0): FrameGovernor {
  let step = start;
  let skip = SETTLE_FRAMES;
  let window: number[] = [];
  let settled = false;
  let strikes = 0;
  let smoothMs = 0;
  let retried = false;
  let gauges: number[] = [];
  let gauged = false;
  /** The best step still open: one that failed in front of the reader is not tried again. */
  let best = 0;

  const change = (next: number) => {
    step = next;
    skip = SETTLE_FRAMES;
    window = [];
    strikes = 0;
    smoothMs = 0;
    gauges = [];
    return true;
  };

  return {
    get step() {
      return step;
    },
    get settled() {
      return settled;
    },
    sample(intervalMs) {
      if (step > LAST_LIVE || !(intervalMs > 0) || intervalMs > PAUSE_MS) return false;
      if (skip > 0) {
        skip -= 1;
        return false;
      }
      window.push(intervalMs);
      if (window.length < WINDOW) return false;
      const typical = percentile(window, settled ? 0.8 : 0.5);
      const elapsed = window.reduce((sum, value) => sum + value, 0);
      window = [];
      const { budget } = QUALITY_STEPS[step];
      if (typical > budget * (step === LAST_LIVE ? HOPELESS : TOLERANCE)) {
        strikes += 1;
        smoothMs = 0;
        if (settled && strikes < PATIENCE) return false;
        if (settled) best = step + 1;
        return change(step === LAST_LIVE ? step + 1 : stepFor(step, typical));
      }
      settled = true;
      strikes = 0;
      smoothMs += elapsed;
      if (!gauged && step > best && !retried && smoothMs >= RETRY_MS) {
        retried = true;
        return change(step - 1);
      }
      return false;
    },
    gauge(gpuMs) {
      gauged = true;
      if (!settled || step <= best || step > LAST_LIVE) return false;
      gauges.push(gpuMs);
      if (gauges.length < GAUGES) return false;
      const worst = Math.max(...gauges);
      gauges = [];
      for (let k = best; k < step; k += 1) {
        if (expected(worst, step, k) <= HEADROOM * QUALITY_STEPS[k].budget) return change(k);
      }
      return false;
    },
    settle() {
      skip = SETTLE_FRAMES;
      window = [];
    },
  };
}
