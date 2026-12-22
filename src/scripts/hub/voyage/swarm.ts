// The fireflies of the canal on the shared synchrony model (firefly-sync.ts): who flashes when,
// and how much light that puts into each tree. DOM-free; the renderer reads the two arrays.

import { createRng } from "../../_shared/scene-runtime";
import { advanceDriver, boostCoupling, configureGrid, createFlashField, flashIntensity, seedFirefly, stepField, triggerFlash, SPECIES, type Driver } from "../firefly-sync";
import type { Fly } from "./canal-core";

/** Field units per metre: the shared model works at the scale of screen pixels. */
const UNITS = 10;
const HALF_WIDTH_M = 90;
/** Fireflies further than this from the eye are lost in mist and rest; the far shore is inside it. */
const REACH_M = 118;
/** How fast a call runs from tree to tree, and how fast it fills one tree, in metres per second. */
const CALL_SPEED = 11;
const FILL_SPEED = 26;
/** A coarse step is enough: the shader draws the curves and spreads the starts inside it. */
export const SWARM_STEP_S = 1 / 15;
/** Glow cells per tree: four across, two up. */
export const CELLS = 8;

export interface Swarm {
  /** Per firefly: start of the last flash, attack, decay, peak. */
  readonly flash: Float32Array;
  /** Light per glow cell. */
  readonly glow: Float32Array;
  /** Mean light of the trees in view, 0..1. */
  readonly light: number;
  /** Steps taken so far; the arrays only change with it. */
  readonly steps: number;
  /**
   * One fixed step at time t. `unity` runs from 0 (scattered) to 1 (the whole bank together). A
   * driver is the reader's rhythm, beaten at a spot on the water.
   */
  step(t: number, eyeZ: number, unity: number, beat?: { driver: Driver; x: number; z: number } | null): void;
  /** A ring of flashes that runs outwards from a spot on the water. */
  call(t: number, x: number, z: number): void;
  /**
   * One tree flashes as a whole, the next one answers, away down the canal; with unity 1 the
   * whole shore answers at once.
   */
  chorus(t: number, eyeZ: number, unity: number): void;
}

export function createSwarm(flies: readonly Fly[], rows: number, seed: number): Swarm {
  const rng = createRng(seed ^ 0x77a3);
  const field = createFlashField(Math.max(1, flies.length));
  field.count = flies.length;
  const flash = new Float32Array(Math.max(1, flies.length) * 4);
  const glow = new Float32Array(Math.max(1, rows) * CELLS);
  const crowd = new Float32Array(glow.length);
  let depth = 1;
  flies.forEach((fly, i) => {
    seedFirefly(field, i, rng);
    field.x[i] = -fly.z * UNITS;
    field.y[i] = (fly.x + HALF_WIDTH_M) * UNITS;
    depth = Math.max(depth, field.x[i]);
    if (fly.row >= 0) crowd[fly.row * CELLS + fly.cell] += 1;
  });
  configureGrid(field, depth, 2 * HALF_WIDTH_M * UNITS, 4.5 * UNITS);
  let light = 0;
  let steps = 0;

  /** When a called light falls in with its tree; Infinity while none has called. */
  const joinAt = new Float64Array(Math.max(1, flies.length)).fill(Infinity);

  /** Every tree in reach takes up one beat after its own delay, from the trunk outwards. */
  const answer = (t: number, delay: (fly: Fly) => number) => {
    boostCoupling(field, t);
    flies.forEach((fly, i) => {
      if (!field.live[i]) return;
      field.active[i] = 1;
      field.boutEnd[i] = Math.max(field.boutEnd[i], t + 14 + 8 * rng());
      joinAt[i] = t + delay(fly) + Math.abs(fly.x - fly.treeX) / FILL_SPEED + 0.06 * rng();
    });
  };

  return {
    flash,
    glow,
    get light() {
      return light;
    },
    get steps() {
      return steps;
    },
    step(t, eyeZ, unity, beat) {
      steps += 1;
      let lit = 0;
      let live = 0;
      for (let i = 0; i < flies.length; i += 1) {
        const ahead = eyeZ - flies[i].z;
        field.live[i] = ahead > -2 && ahead < REACH_M ? 1 : 0;
        if (t >= joinAt[i]) {
          joinAt[i] = Infinity;
          // One that flashed a moment ago stays dark now and comes in on the next beat.
          if (!triggerFlash(field, i, t)) field.phase[i] = 0;
        }
        field.couple[i] = SPECIES[field.species[i]].coupling * (1.9 + 1.5 * unity);
      }
      if (beat) {
        beat.driver.x = -beat.z * UNITS;
        beat.driver.y = (beat.x + HALF_WIDTH_M) * UNITS;
        advanceDriver(beat.driver, SWARM_STEP_S);
      }
      stepField(field, t, SWARM_STEP_S, rng, null, beat?.driver);
      glow.fill(0);
      for (let i = 0; i < flies.length; i += 1) {
        if (!field.live[i]) continue;
        const value = flashIntensity(field, i, t);
        const o = i * 4;
        flash[o] = Math.max(-1e6, field.flashAt[i]);
        flash[o + 1] = field.attack[i];
        flash[o + 2] = field.decay[i];
        flash[o + 3] = field.peak[i];
        live += 1;
        lit += value;
        if (flies[i].row < 0) continue;
        const cell = flies[i].row * CELLS + flies[i].cell;
        glow[cell] += value / Math.max(4, crowd[cell]);
      }
      light = live > 0 ? lit / live : 0;
    },
    call(t, x, z) {
      answer(t, (fly) => Math.hypot(fly.treeX - x, fly.treeZ - z) / CALL_SPEED);
    },
    chorus(t, eyeZ, unity) {
      answer(t, (fly) => ((1 - unity) * Math.max(0, eyeZ - fly.treeZ)) / CALL_SPEED);
    },
  };
}
