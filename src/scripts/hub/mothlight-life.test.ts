import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createRng } from "../_shared/scene-runtime";
import { createFlight, emergeShake, wildFlowers, wildOpen } from "./mothlight-life";

describe("moth garden life", () => {
  it("keeps the wild moonflowers clear of the novels' flowers and the post, and lower than them", () => {
    const cards = [420, 640, 860];
    const list = wildFlowers(1080, cards, 200, 80, createRng(7));
    assert.ok(list.length >= 6, `${list.length} wild flowers`);
    for (const fl of list) {
      assert.ok(fl.x >= 10 && fl.x <= 1070, "inside the bed");
      assert.ok(Math.abs(fl.x - 200) >= 26, "clear of the lantern post");
      for (const c of cards) assert.ok(Math.abs(fl.x - c) >= 26, "clear of a novel's flower");
      assert.ok(fl.stem <= 80 * 0.5 + 1e-9, "well under the novels' stems");
      assert.ok(fl.wakes >= 0 && fl.wakes <= 0.3);
    }
    assert.deepEqual(wildFlowers(1080, cards, 200, 80, createRng(7)), list, "the same garden for the same seed");
  });

  it("opens the wild flowers after dusk and folds them before dawn", () => {
    assert.equal(wildOpen(0, 0.2), 0, "closed at dusk for a late waker");
    assert.equal(wildOpen(0.5, 0.3), 1, "open in the middle of the night");
    assert.ok(wildOpen(1, 0) < 0.3, "mostly folded at dawn");
  });

  it("shakes the cocoon only while the moth works its way out", () => {
    for (const t of [0.3, 1.1, 2.7]) {
      assert.equal(Math.abs(emergeShake(0, t)), 0);
      assert.equal(Math.abs(emergeShake(0.5, t)), 0);
    }
    assert.ok([0.1, 0.17, 0.23].some((t) => Math.abs(emergeShake(0.2, t)) > 0.05), "it shivers mid-way");
  });

  it("makes four numbers per moth in the flight", () => {
    const flight = createFlight(26, createRng(3));
    assert.equal(flight.length, 26 * 4);
    for (let i = 0; i < 26; i++) assert.ok(flight[i * 4 + 3] >= 0.6 && flight[i * 4 + 3] <= 1.4, "size in range");
  });
});
