import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boatZ, canalX } from "./camera-core";
import { BARGE_AHEAD, buildInstances, CANAL_SEED, KIND, layoutCanal, lowerBound, PLATES, STRIDE, type Card, type PlateSet } from "./canal-core";
import type { JourneySide } from "./journey-core";

const points: [number, number, number][] = [[0.3, 0.5, -0.4], [0.7, 0.6, 0.5], [0.5, 0.8, 0]];
const plates = Object.fromEntries(
  PLATES.map((name) => [name, { file: `${name}.avif`, w: name === "far-bank" ? 90 : 10, h: 10, ground: 0.04, points }]),
) as unknown as PlateSet;
const SIDES: JourneySide[] = [0, 1, -1, 1, -1, 0, 0];
const canal = layoutCanal(SIDES, plates, CANAL_SEED);
const isTree = (card: Card) => card.plate.startsWith("lamphu");
/** Distance from the centre line to the near edge of a card. */
const inner = (card: Card) => Math.abs(card.x - canalX(card.z)) - (plates[card.plate].w * card.scale) / 2;

describe("voyage canal", () => {
  it("is the same canal for the same seed", () => {
    assert.deepEqual(layoutCanal(SIDES, plates, CANAL_SEED), canal);
    assert.notDeepEqual(layoutCanal(SIDES, plates, 7).cards, canal.cards);
  });

  it("keeps the arrival picture when the journey gets shorter", () => {
    const inSight = (layout: typeof canal) => layout.cards.filter((card) => card.z > -80).map(({ plate, x, z, scale, flip }) => ({ plate, x, z, scale, flip }));
    assert.deepEqual(inSight(layoutCanal(SIDES.slice(0, 4).concat(0), plates, CANAL_SEED)), inSight(canal));
  });

  it("stands each house on the side its section asks for, and two dim ones at a centred stop", () => {
    for (const house of canal.houses) {
      assert.equal(Math.sign(house.x - canalX(house.z)), house.side);
      if (SIDES[house.stop] !== 0) assert.equal(house.side, SIDES[house.stop]);
      assert.equal(house.light === 1, SIDES[house.stop] !== 0);
    }
    assert.equal(canal.houses.filter((house) => house.stop === 5).length, 2);
    assert.ok(canal.houses.length + canal.barges.length <= 8, "the shader has room for eight lamps");
  });

  it("opens the view from the boat to a house in the moment before its stop", () => {
    for (const house of canal.houses.filter((item) => item.light === 1)) {
      const eyeZ = boatZ(house.stop - 0.35);
      for (const card of canal.cards) {
        const before = card.z > house.z && card.z < eyeZ - 6;
        if (!isTree(card) || !before || Math.sign(card.x - canalX(card.z)) !== house.side) continue;
        // A crown of the second row may stand beside the line of sight, never across it.
        assert.ok(inner(card) > 5, `${card.plate} at ${card.z} stands before house ${house.stop}`);
      }
    }
  });

  it("leaves open water along the middle", () => {
    for (const card of canal.cards.filter(isTree)) assert.ok(inner(card) >= 2.29, `${card.plate} at ${card.z} hangs over the lane`);
  });

  it("sends one covered boat down each side of the lane, past the last house", () => {
    assert.deepEqual(canal.barges.map((barge) => barge.side), [-1, 1]);
    for (const [i, barge] of canal.barges.entries()) {
      assert.equal(Math.sign(barge.x - canalX(barge.z)), barge.side);
      assert.ok(barge.z < boatZ(SIDES.length - 2) - BARGE_AHEAD);
      const card = canal.cards.find((item) => item.house === canal.houses.length + i);
      assert.ok(card?.plate.startsWith("barge"));
    }
  });

  it("lays lilies on the water, flowers inside their bed", () => {
    const beds = canal.cards.filter((card) => card.plate === "lily");
    const flowers = canal.cards.filter((card) => card.plate === "bloom");
    assert.ok(beds.length > 6 && flowers.length > beds.length);
    for (const flower of flowers) {
      const half = (bed: Card) => (plates.lily.w * bed.scale) / 2;
      assert.ok(beds.some((bed) => Math.abs(flower.x - bed.x) < half(bed) && Math.abs(flower.z - bed.z) < half(bed)));
    }
  });

  it("works with no stops at all", () => {
    const bare = layoutCanal([], plates, CANAL_SEED);
    assert.equal(bare.houses.length, 0);
    assert.ok(buildInstances(bare, plates, 1).z.length > 0);
  });
});

describe("voyage instances", () => {
  const built = buildInstances(canal, plates, CANAL_SEED);

  it("sorts far to near for blending, and the plates alone near to far for depth", () => {
    assert.equal(built.data.length, built.z.length * STRIDE);
    for (let i = 1; i < built.z.length; i += 1) assert.ok(built.z[i] >= built.z[i - 1]);
    for (let i = 1; i < built.solidDepth.length; i += 1) assert.ok(built.solidDepth[i] >= built.solidDepth[i - 1]);
    assert.equal(built.solidDepth.length, canal.cards.length);
    for (let i = 0; i < built.solidDepth.length; i += 1) assert.equal(built.solid[i * STRIDE + 3], KIND.plate);
  });

  it("keeps what belongs to a boat around x = 0, for the frame to place", () => {
    const slot = (i: number) => -2 - built.data[i * STRIDE + 10];
    const kinds: number[] = [];
    for (let i = 0; i < built.z.length; i += 1) {
      if (slot(i) < canal.houses.length) continue;
      kinds.push(built.data[i * STRIDE + 3]);
      assert.ok(Math.abs(built.data[i * STRIDE]) <= plates.barge.w / 2);
      assert.ok(built.data[i * STRIDE + 6] === PLATES.indexOf("barge") || built.data[i * STRIDE + 6] === PLATES.indexOf("barge-b"));
    }
    assert.equal(kinds.filter((kind) => kind === KIND.plate).length, 2);
    assert.ok(kinds.filter((kind) => kind === KIND.halo).length >= 4);
  });

  it("links every light to an oscillator and every lit tree to its own glow row", () => {
    const rows = new Set<number>();
    for (let i = 0; i < built.z.length; i += 1) {
      const kind = built.data[i * STRIDE + 3];
      const link = built.data[i * STRIDE + 10];
      if (kind === KIND.fly) assert.ok(link >= 0 && link < built.flies.length);
      if (kind === KIND.plate && link >= 0) {
        assert.ok(!rows.has(link));
        rows.add(link);
      }
    }
    assert.equal(rows.size, built.glowRows);
    for (const fly of built.flies) assert.ok(fly.row >= -1 && fly.row < built.glowRows && fly.cell >= 0 && fly.cell < 8);
  });

  it("finds the first value at or above a bound", () => {
    const values = Float32Array.from([-9, -4, -4, 0, 2]);
    assert.equal(lowerBound(values, -10), 0);
    assert.equal(lowerBound(values, -4), 1);
    assert.equal(lowerBound(values, 1), 4);
    assert.equal(lowerBound(values, 3), 5);
  });
});
