// Pure rule of the resonance tone (scripts/hizumi/audio.ts).

/** Beat of the two close tones in Hz: slow while calibrated, faster toward the 72-hour mark; none off the ship. */
export function beatFor(track: string, runaway: number | null): number | null {
  if (track !== "a" && track !== "c") return null;
  if (runaway === null) return 0.4;
  return 0.6 + Math.min(1, runaway / 72) * 3.4;
}
