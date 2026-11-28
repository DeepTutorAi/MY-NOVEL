import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COMET_CYCLE_DAYS, COMET_NIGHTS, cometNight, threadCount } from "./lightfall-core";

describe("constellation sky life", () => {
  it("brings the comet for five nights in every cycle, one step further each night", () => {
    const seen: number[] = [];
    for (let d = 0; d < COMET_CYCLE_DAYS * 4; d++) seen.push(cometNight(new Date(2026, 10, 1 + d, 21, 0)));
    assert.equal(seen.filter((n) => n >= 0).length, COMET_NIGHTS * 4);
    const start = seen.indexOf(0);
    assert.ok(start >= 0);
    assert.deepEqual(seen.slice(start, start + COMET_NIGHTS), [0, 1, 2, 3, 4]);
    assert.equal(seen[start + COMET_NIGHTS], -1);
  });

  it("counts the small hours as the evening before", () => {
    const evening = cometNight(new Date(2026, 10, 25, 22, 0));
    assert.equal(cometNight(new Date(2026, 10, 26, 3, 0)), evening);
  });

  it("draws the falls with fewer, finer threads at every tier", () => {
    assert.ok(threadCount(200, 0) <= 22);
    assert.ok(threadCount(200, 1) <= 16);
    assert.equal(threadCount(200, 2), 1);
    assert.ok(threadCount(10, 0) >= 8);
  });
});
