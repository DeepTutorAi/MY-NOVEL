import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bankLayout, cottages, farShoreBand, shoreLamps, type FarShore } from "./firefly-bank";
import { canalResidents, moonPathStrength, sampanX } from "./firefly-life";
import type { CardInfo } from "./world/types";

const card = (slug: string, x: number, kind: CardInfo["kind"] = "open", read: number | null = null): CardInfo => ({
  slug,
  kind,
  index: 0,
  accent: "#c24b3a",
  rect: { x, y: 0, w: 300, h: 400 },
  media: { x, y: 0, w: 300, h: 200 },
  body: { x, y: 200, w: 300, h: 200 },
  read,
  finished: false,
  stateText: "",
  titleTh: slug,
});

describe("canal life", () => {
  it("lights most neighbours at supper and few after midnight", () => {
    assert.ok(canalResidents(0.2) > 0.7);
    assert.ok(canalResidents(0.7) < 0.15);
    assert.ok(canalResidents(1) > canalResidents(0.8), "cooking fires before dawn");
  });

  it("lays the moon's path only when the moon is up enough to light it", () => {
    assert.equal(moonPathStrength(0), 0);
    assert.equal(moonPathStrength(0.5), 1);
    assert.ok(moonPathStrength(0.25) > 0.5 && moonPathStrength(0.25) < 1);
  });

  it("crosses the sampan from right to left", () => {
    assert.equal(sampanX({ p: 0, x0: 0, x1: 1000 }), 1000);
    assert.equal(sampanX({ p: 1, x0: 0, x1: 1000 }), 0);
  });

  it("keeps the neighbours' cottages off the novel houses and lights them by the clock", () => {
    const bank = bankLayout([card("a", 0), card("b", 400, "open", 0.5), card("c", 800, "locked")], { w: 1080, h: 216, boxX: 0, boxW: 1080 }, 1, 7);
    const dark = cottages(bank, 0);
    const lit = cottages(bank, 1);
    assert.ok(dark.length >= 2, `${dark.length} cottages`);
    assert.deepEqual(
      dark.map((c) => c.x),
      lit.map((c) => c.x),
      "the same cottages every night",
    );
    assert.ok(dark.every((c) => !c.lit) && lit.every((c) => c.lit));
    for (const c of dark) for (const hs of bank.houses) assert.ok(Math.abs(c.x - hs.x) >= hs.w * 0.6 + c.w * 0.5, "a cottage's lamp stands clear of each novel house");
    assert.equal(bank.houses.length, 3, "the novel houses are untouched");
  });

  it("paints the far shore in a band round the waterline and lights more of its lamps at supper", () => {
    const far = (residents: number): FarShore => ({ w: 1280, waterY: 160, h: 400, scale: 1, seed: 11, residents });
    const band = farShoreBand(far(0.5));
    assert.ok(band.top < 160 - band.farH * 2, "the haze above the crowns fits");
    assert.ok(band.bottom > 160 + band.farH, "the reflection fits");
    assert.ok(band.bottom - band.top < 120, `a narrow band (${band.bottom - band.top} px), not the whole window`);
    const supper = shoreLamps(far(1));
    const late = shoreLamps(far(0));
    assert.ok(supper.length >= 2 && supper.length >= late.length, `${supper.length} lamps at supper, ${late.length} late`);
    for (const lamp of supper) assert.ok(lamp.x > 0 && lamp.x < 1280 && lamp.lift > 0);
    assert.deepEqual(
      late.map((l) => l.x),
      supper.map((l) => l.x).filter((x) => late.some((l) => l.x === x)),
      "late lamps are among the supper lamps",
    );
  });
});
