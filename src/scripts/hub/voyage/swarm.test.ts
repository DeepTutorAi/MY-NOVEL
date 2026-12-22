import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MIN_FLASH_INTERVAL } from "../firefly-sync";
import type { Fly } from "./canal-core";
import { CELLS, createSwarm, SWARM_STEP_S, type Swarm } from "./swarm";

const EACH = 30;
/** Four trees, 12 m apart. */
const flies: Fly[] = [0, 1, 2, 3].flatMap((tree) =>
  Array.from({ length: EACH }, (_, i) => ({ x: -6 + (i % 6) * 0.8, z: -12 * (tree + 1), treeX: -4, treeZ: -12 * (tree + 1), row: tree, cell: i % CELLS })),
);
const startOf = (swarm: Swarm, fly: number) => swarm.flash[fly * 4];
/** Share of a tree's lights that start a flash in [from, from + 0.45) while the swarm runs. */
const together = (swarm: Swarm, tree: number, from: number, unity: number) => {
  const seen = new Set<number>();
  for (let t = 2 + SWARM_STEP_S; t < from + 0.45; t += SWARM_STEP_S) {
    swarm.step(t, 0, unity);
    for (let i = 0; i < EACH; i += 1) if (startOf(swarm, tree * EACH + i) >= from) seen.add(i);
  }
  return seen.size / EACH;
};

describe("voyage swarm", () => {
  it("never flashes one light twice within the safe interval, calls and choruses included", () => {
    const swarm = createSwarm(flies, 4, 5);
    const last = new Float64Array(flies.length).fill(-1e6);
    for (let i = 1; i <= 900; i += 1) {
      const t = i * SWARM_STEP_S;
      if (i % 40 === 10) swarm.call(t, 0, -5);
      if (i % 70 === 20) swarm.chorus(t, 0, 0.5);
      swarm.step(t, 0, 0.8);
      flies.forEach((_, f) => {
        const at = startOf(swarm, f);
        if (at !== last[f] && last[f] > 0) assert.ok(at - last[f] >= MIN_FLASH_INTERVAL - 1e-3, `gap ${at - last[f]}`);
        last[f] = at;
      });
    }
  });

  it("gathers a whole tree one beat after a chorus, tree after tree at arrival, all at once at the landing", () => {
    for (const unity of [0, 1]) {
      for (const tree of [0, 2]) {
        const swarm = createSwarm(flies, 4, 9);
        for (let t = SWARM_STEP_S; t < 2; t += SWARM_STEP_S) swarm.step(t, 0, unity);
        swarm.chorus(2, 0, unity);
        const delay = ((1 - unity) * 12 * (tree + 1)) / 11;
        const share = together(swarm, tree, 2 + delay + 0.95, unity);
        assert.ok(share > 0.7, `unity ${unity}, tree ${tree}: ${share}`);
      }
    }
  });

  it("lights the cells of the trees in reach and leaves the rest dark", () => {
    const swarm = createSwarm(flies, 4, 3);
    let seen = 0;
    for (let i = 1; i < 120; i += 1) {
      swarm.step(i * SWARM_STEP_S, 0, 1);
      seen = Math.max(seen, ...swarm.glow);
      assert.ok(swarm.light >= 0 && swarm.light <= 1);
      for (const value of swarm.glow) assert.ok(value >= 0 && value <= 1.5);
    }
    assert.ok(seen > 0.2);
    swarm.step(20, -200, 1);
    assert.equal(swarm.light, 0);
    assert.ok(swarm.glow.every((value) => value === 0));
    assert.equal(swarm.steps, 120);
  });

  it("copes with an empty canal", () => {
    const swarm = createSwarm([], 0, 1);
    swarm.call(0, 0, 0);
    swarm.step(1, 0, 0);
    assert.equal(swarm.light, 0);
  });
});
