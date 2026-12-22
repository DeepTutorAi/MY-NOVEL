// Small lights in the garden's air (pure): glow-worms in the fern hollow, dust in the moonlight along the path, and
// pollen that rises where a flower opens or the ground is touched.

import { clamp, groundY, pathX, smooth, type Rgb, type Vec3, type View } from "./garden-core";

/** Floats of one light: place, radius, colour, 0 (spark.vert.glsl). */
export const SPARK_STRIDE = 8;
const WORMS = 36;
const DUST = 110;
const POLLEN = 90;
const HOLLOW = { from: -42.6, to: -52 } as const;
const WORM: Rgb = [0.62, 0.72, 0.16];
const FAR_M = 13;

interface Grain {
  at: Vec3;
  v: Vec3;
  age: number;
  life: number;
  tone: Rgb;
}

export interface GardenAir {
  /** Pollen goes up from a place. */
  puff(at: Vec3, count: number, tone: Rgb): void;
  step(dt: number): void;
  /** Writes the lights in sight and says how many; `moon` dims and tints the dust. */
  write(out: Float32Array, view: View, t: number, moon: Rgb): number;
  readonly busy: boolean;
  clear(): void;
}

export function createAir(rng: () => number): GardenAir {
  const worms = Array.from({ length: WORMS }, () => {
    const z = HOLLOW.from + (HOLLOW.to - HOLLOW.from) * rng();
    const x = pathX(z) + (rng() > 0.5 ? 1 : -1) * (1.3 + 2.9 * rng() ** 1.4);
    return { at: [x, groundY(x, z) + 0.03 + 0.2 * rng() ** 2, z] as Vec3, own: rng() };
  });
  const dust = Array.from({ length: DUST }, (_, i) => {
    const z = -1 - (i / DUST) * 66;
    return { at: [pathX(z) + (rng() - 0.5) * 4.6, 0.5 + 2.1 * rng(), z] as Vec3, own: rng() };
  });
  let grains: Grain[] = [];

  return {
    get busy() {
      return grains.length > 0;
    },
    puff(at, count, tone) {
      for (let i = 0; i < count && grains.length < POLLEN; i += 1) {
        const a = rng() * Math.PI * 2;
        const r = rng();
        grains.push({ at: [...at], v: [Math.cos(a) * 0.34 * r, 0.28 + 0.5 * rng(), Math.sin(a) * 0.2 * r], age: -0.25 * rng(), life: 1.6 + 1.8 * rng(), tone });
      }
    },
    step(dt) {
      for (const grain of grains) {
        grain.age += dt;
        if (grain.age < 0) continue;
        const slow = Math.exp(-1.3 * dt);
        grain.v = [grain.v[0] * slow, grain.v[1] * slow - 0.05 * dt, grain.v[2] * slow];
        grain.at = [grain.at[0] + grain.v[0] * dt, grain.at[1] + grain.v[1] * dt, grain.at[2] + grain.v[2] * dt];
      }
      grains = grains.filter((grain) => grain.age < grain.life);
    },
    write(out, view, t, moon) {
      const room = Math.floor(out.length / SPARK_STRIDE);
      const eyeZ = view.eye[2];
      let count = 0;
      const put = (x: number, y: number, z: number, radius: number, tone: Rgb, power: number) => {
        const d = eyeZ - z;
        if (count >= room || d < 0.7 || d > FAR_M || power < 0.004) return;
        const near = smooth(0.7, 1.5, d) * (1 - smooth(FAR_M - 4, FAR_M, d));
        out.set([x, y, z, radius, tone[0] * power * near, tone[1] * power * near, tone[2] * power * near, 0], count * SPARK_STRIDE);
        count += 1;
      };
      for (const { at, own } of worms) {
        const pulse = 0.5 + 0.5 * Math.sin(t * (0.5 + 0.5 * own) + own * 40);
        put(at[0], at[1], at[2], 0.014 + 0.007 * own, WORM, 0.42 * (0.3 + 0.7 * pulse * pulse));
      }
      for (const { at, own } of dust) {
        const x = at[0] + 0.35 * Math.sin(t * 0.13 + own * 50);
        const y = at[1] + 0.2 * Math.sin(t * 0.21 + own * 80);
        put(x, y, at[2] + 0.2 * Math.sin(t * 0.1 + own * 20), 0.008 + 0.006 * own, moon, 0.10 * clamp(0.5 + 0.7 * Math.sin(t * 0.8 + own * 60), 0, 1));
      }
      for (const { at, age, life, tone } of grains) {
        if (age >= 0) put(at[0], at[1], at[2], 0.013, tone, 0.8 * smooth(0, 0.15, age) * (1 - age / life));
      }
      return count;
    },
    clear() {
      grains = [];
    },
  };
}
