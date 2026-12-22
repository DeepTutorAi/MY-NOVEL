import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { journeyAt, MARKS } from "./journey-core";

describe("canal journey", () => {
  it("starts at the pier, ends on the open water and stays there past either end", () => {
    assert.equal(journeyAt(0, 2000), 0);
    assert.equal(journeyAt(-80, 2000), 0);
    assert.equal(journeyAt(2000, 2000), MARKS.length - 1);
    assert.equal(journeyAt(2600, 2000), MARKS.length - 1);
  });

  it("keeps an even pace", () => {
    for (let y = 0; y < 2000; y += 100) {
      assert.ok(Math.abs(journeyAt(y + 100, 2000) - journeyAt(y, 2000) - (MARKS.length - 1) / 20) < 1e-9);
    }
  });

  it("waits at the pier on a page that cannot scroll", () => {
    assert.equal(journeyAt(0, 0), 0);
    assert.equal(journeyAt(50, Number.NaN), 0);
  });
});
