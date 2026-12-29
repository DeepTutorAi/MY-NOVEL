import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createRng } from "../../_shared/scene-runtime";
import { BIT_STRIDE, createAir, dragonflyAt, KIND, MAX_BITS, type AirState } from "./rooms-air";
import { doorZ, HALF } from "./rooms-core";

const state = (z: number, t = 30, more: Partial<AirState> = {}): AirState => ({ t, z, eye: [0, 1.44, z], drift: 0, wind: 0, read: 0, cranes: -1, ...more });
const START = 0;
const SUMMER = 4;
const END = doorZ(3) - 2.15;

/** The pieces of one moment as rows. */
function look(air: ReturnType<typeof createAir>, at: AirState) {
  const out = new Float32Array(MAX_BITS * BIT_STRIDE);
  const count = air.write(out, at);
  return Array.from({ length: count }, (_, i) => {
    const [x, y, z, size, turn, tilt, kind, alpha] = out.subarray(i * BIT_STRIDE);
    return { x, y, z, size, turn, tilt, kind, alpha };
  });
}
const fresh = () => createAir(createRng(5));
const ofKind = (rows: ReturnType<typeof look>, kind: number) => rows.filter((row) => row.kind === kind);

describe("what moves in the air of the rooms", () => {
  it("depends on nothing but the time and the place", () => {
    const air = fresh();
    const first = look(air, state(START, 12));
    look(air, state(END, 80));
    assert.deepEqual(look(air, state(START, 12)), first);
  });

  it("comes from far to near, inside the rooms and never right before the eye", () => {
    const air = fresh();
    for (const z of [START, 2.4, SUMMER, 9, 13, END]) {
      const rows = look(air, state(z));
      assert.ok(rows.every((row, i) => i === 0 || row.z <= rows[i - 1].z), `order at ${z}`);
      for (const row of rows.filter(({ kind }) => kind <= KIND.snow && kind !== KIND.dragonfly)) {
        assert.ok(Math.abs(row.x) < HALF && row.y >= 0 && row.z - z > 1.3, `${JSON.stringify(row)} at ${z}`);
      }
    }
  });

  it("gives each room its own: petals, dragonflies, leaves, snow", () => {
    const air = fresh();
    const kinds = (z: number) => [...new Set(look(air, state(z)).map(({ kind }) => kind))].sort();
    assert.deepEqual(kinds(START), [KIND.petal]);
    assert.deepEqual(kinds(SUMMER), [KIND.dragonfly]);
    assert.deepEqual(kinds(9), [KIND.leaf]);
    assert.deepEqual(kinds(13.8), [KIND.snow]);
  });

  it("keeps dragonflies among the irises, without a jump between two moments", () => {
    const number = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
    for (let i = 0; i < 3; i += 1) {
      for (let t = 0; t < 40; t += 1 / 60) {
        const { at } = dragonflyAt(i, t, number);
        const next = dragonflyAt(i, t + 1 / 60, number).at;
        assert.ok(Math.abs(at[0]) < HALF && at[1] > 0.5 && at[2] < doorZ(1), String(at));
        assert.ok(Math.hypot(next[0] - at[0], next[1] - at[1], next[2] - at[2]) < 0.35, `jump at ${t}`);
      }
    }
  });

  it("throws up pieces and gold where a wall was touched, and lets them go", () => {
    const air = fresh();
    air.burst([0.4, 1.3, doorZ(0)], [0, 0, -1], 0, 30);
    assert.equal(ofKind(look(air, state(START, 29.9)), KIND.gold).length, 0);
    const soon = ofKind(look(air, state(START, 30.3)), KIND.gold);
    assert.ok(soon.length > 8 && soon.every(({ x, z }) => Math.abs(x - 0.4) < 0.7 && z < doorZ(0)));
    assert.equal(ofKind(look(air, state(START, 35)), KIND.gold).length, 0);
  });

  it("sends more lanterns up for those who have read more, and one from wherever the sky was touched", () => {
    const air = fresh();
    const some = ofKind(look(air, state(END)), KIND.lantern).length;
    const many = ofKind(look(air, state(END, 30, { read: 1 })), KIND.lantern).length;
    assert.ok(some > 40 && many > some * 1.3, `${some} and ${many}`);
    air.release([1, 2, doorZ(3) + 9], 30);
    const near = (t: number) => ofKind(look(air, state(END, t)), KIND.lantern).find(({ x, z }) => Math.abs(z - doorZ(3) - 9) < 2.1 && Math.abs(x - 1) < 0.4 && z > doorZ(3) + 9);
    const [young, old] = [near(32), near(38)];
    assert.ok(young && old && old.y > young.y + 1, `${young?.y} to ${old?.y}`);
    assert.equal(ofKind(look(air, state(START, 32)), KIND.lantern).length, 0, "nothing of it before the last doors open");
  });

  it("lets cranes cross the view only on their way", () => {
    const air = fresh();
    assert.equal(ofKind(look(air, state(END)), KIND.wing).length, 0);
    const [early, late] = [0.3, 0.6].map((cranes) => ofKind(look(air, state(END, 30, { cranes })), KIND.wing));
    assert.equal(early.length, 14);
    assert.ok(Math.max(...late.map(({ x }) => x)) > Math.max(...early.map(({ x }) => x)) + 5);
  });

  it("never holds more than there is room for", () => {
    const air = fresh();
    for (let i = 0; i < 30; i += 1) {
      air.burst([0, 1, doorZ(3)], [0, 0, -1], 3, 30);
      air.release([i / 10, 2, doorZ(3) + 9], 30);
    }
    const out = new Float32Array(MAX_BITS * BIT_STRIDE);
    assert.ok(air.write(out, state(END, 31, { read: 1, cranes: 0.5 })) <= MAX_BITS);
  });
});
