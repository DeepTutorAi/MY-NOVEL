// Pure rule of the backdrop's moiré (scripts/hizumi/backdrop.ts): the resonance made visible.

/** Line opacity by track and runaway hours; null hours = the device still calibrated. Absent ashore and in the record. */
export function moireStrength(track: string, runaway: number | null): number {
  if (track !== "a" && track !== "c") return 0;
  if (runaway === null) return 0.018;
  return Math.min(0.085, 0.03 + (runaway / 72) * 0.055);
}
