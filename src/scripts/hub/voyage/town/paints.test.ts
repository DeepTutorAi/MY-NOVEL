import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PAINTS, paintNumber, paletteAt } from "./paints";

const luma = (hour: number, name: (typeof PAINTS)[number]) => {
  const colours = paletteAt(hour);
  const at = paintNumber(name) * 4;
  return 0.299 * colours[at] + 0.587 * colours[at + 1] + 0.114 * colours[at + 2];
};

describe("the palette of the hour", () => {
  it("moves without a jump through the whole day", () => {
    let before = Uint8Array.from(paletteAt(0));
    for (let minute = 1; minute <= 24 * 60; minute++) {
      const now = paletteAt((minute / 60) % 24);
      for (let i = 0; i < PAINTS.length * 4; i++) assert.ok(Math.abs(now[i] - before[i]) <= 4, `minute ${minute}, byte ${i}: ${before[i]} -> ${now[i]}`);
      before = Uint8Array.from(now);
    }
  });

  it("keeps the order of the shades at every hour", () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      const shades = (["ink", "night", "indigo", "slate", "peri", "haze", "mist", "white"] as const).map((name) => luma(hour, name));
      for (let i = 1; i < shades.length; i++) assert.ok(shades[i] > shades[i - 1], `${hour}: ${PAINTS[i]}`);
    }
  });

  it("is brighter at noon than at midnight", () => {
    for (const name of ["indigo", "slate", "sky1", "sky3"] as const) assert.ok(luma(12, name) > luma(0, name) + 25, name);
  });
});
