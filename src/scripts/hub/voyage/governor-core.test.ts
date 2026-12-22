import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createFrameGovernor, DUE, GAUGES, LAST_LIVE, PATIENCE, percentile, QUALITY_STEPS, RETRY_MS, SETTLE_FRAMES, stepFor, WINDOW, type FrameGovernor } from "./governor-core";

/** Feeds one window; returns whether the step changed. */
const windowOf = (governor: FrameGovernor, ms: number) => {
  let changed = false;
  for (let i = 0; i < WINDOW; i += 1) changed = governor.sample(ms) || changed;
  return changed;
};
const started = (step = 0) => {
  const governor = createFrameGovernor(step);
  for (let i = 0; i < SETTLE_FRAMES; i += 1) governor.sample(16.7);
  return governor;
};

describe("voyage governor", () => {
  it("settles on the best step when frames are on time", () => {
    const governor = started();
    assert.equal(governor.settled, false);
    assert.equal(windowOf(governor, 16.7), false);
    assert.equal(governor.settled, true);
    assert.equal(governor.step, 0);
  });

  it("jumps straight to a step that fits before the reader has seen anything", () => {
    const governor = started();
    assert.equal(windowOf(governor, 60), true);
    assert.equal(QUALITY_STEPS[governor.step].tier, "light");
    assert.equal(governor.settled, false);
  });

  it("expects less of smaller steps, and never skips one that would do", () => {
    assert.equal(stepFor(0, 20), 1);
    assert.equal(QUALITY_STEPS[stepFor(0, 60)].tier, "light");
    assert.equal(stepFor(0, 4000), LAST_LIVE);
  });

  it("forgives a short stutter once the scene is on screen", () => {
    const governor = started();
    windowOf(governor, 16.7);
    for (let i = 1; i < PATIENCE; i += 1) assert.equal(windowOf(governor, 40), false);
    windowOf(governor, 16.7);
    assert.equal(windowOf(governor, 40), false);
    assert.equal(governor.step, 0);
  });

  it("gives way to the still picture only when the last step is hopeless", () => {
    const governor = started(LAST_LIVE);
    assert.equal(windowOf(governor, 45), false);
    for (let i = 0; i < PATIENCE; i += 1) windowOf(governor, 90);
    assert.equal(QUALITY_STEPS[governor.step].tier, "poster");
    assert.equal(governor.sample(90), false);
  });

  it("tries the step above once after a long smooth run", () => {
    const governor = started(2);
    const windows = Math.ceil(RETRY_MS / (16.7 * WINDOW)) + 1;
    for (let i = 0; i < windows; i += 1) windowOf(governor, 16.7);
    assert.equal(governor.step, 1);
    for (let i = 0; i < 2 * windows; i += 1) windowOf(governor, 16.7);
    assert.equal(governor.step, 1);
  });

  it("climbs back when the GPU shows clear headroom, as after a start at an idle clock", () => {
    const governor = started();
    windowOf(governor, 60);
    for (let i = 0; i < SETTLE_FRAMES; i += 1) governor.sample(33.3);
    assert.equal(governor.gauge(1), false, "not before it has settled");
    windowOf(governor, 33.3);
    for (let i = 1; i < GAUGES; i += 1) assert.equal(governor.gauge(1.2), false);
    assert.equal(governor.gauge(1.2), true);
    assert.equal(governor.step, 0);
  });

  it("stays put when the GPU is as busy as an integrated one on the light tier", () => {
    const governor = started(3);
    windowOf(governor, 33.3);
    for (let i = 0; i < 10 * GAUGES; i += 1) assert.equal(governor.gauge(12.5), false);
    assert.equal(governor.step, 3);
  });

  it("does not go back to a step that failed in front of the reader", () => {
    const governor = started();
    windowOf(governor, 16.7);
    for (let i = 0; i < PATIENCE; i += 1) windowOf(governor, 30);
    const fallen = governor.step;
    assert.ok(fallen > 0);
    for (let i = 0; i < SETTLE_FRAMES; i += 1) governor.sample(16.7);
    windowOf(governor, 16.7);
    for (let i = 0; i < 3 * GAUGES; i += 1) governor.gauge(0.5);
    assert.ok(governor.step >= 1);
  });

  it("keeps the best step on screens of every rate while each frame is on time", () => {
    const [{ budget }] = QUALITY_STEPS;
    for (const hz of [60, 72, 75, 85, 90, 100, 120, 144, 165, 180, 240]) {
      const tick = 1000 / hz;
      const interval = tick * Math.ceil((budget * DUE) / tick);
      const governor = started();
      for (let i = 0; i < 4 * PATIENCE; i += 1) windowOf(governor, interval);
      assert.equal(governor.step, 0, `${hz} Hz draws every ${interval.toFixed(1)} ms`);
    }
  });

  it("does not take pauses for slow frames", () => {
    const governor = started();
    for (let i = 0; i < 200; i += 1) assert.equal(governor.sample(5000), false);
    assert.equal(governor.step, 0);
  });

  it("reads percentiles", () => {
    assert.equal(percentile([], 0.5), 0);
    assert.equal(percentile([5, 1, 3], 0.5), 3);
    assert.equal(percentile([5, 1, 3], 1), 5);
  });
});
