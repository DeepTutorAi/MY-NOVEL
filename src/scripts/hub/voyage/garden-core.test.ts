import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { createRng } from "../../_shared/scene-runtime";
import { createAir, SPARK_STRIDE } from "./garden-air";
import {
  ACTOR,
  BLOOM_STRIDE,
  boughAt,
  BROOK_Z,
  groundY,
  handLantern,
  carryHand,
  layoutGarden,
  layStones,
  lowerBound,
  moonDir,
  pathX,
  placeAt,
  readGarden,
  screenAt,
  scrollAt,
  soilAhead,
  STONE_TEXELS,
  stopsOf,
  STRIDE,
  viewAt,
  WALK,
  walkAt,
  type PageShape,
  type Vec3,
} from "./garden-core";
import { CALM, createFlock, FRIGHT, MAX_TAME, type MothSight } from "./garden-moths";
import { gardenNight, meteorAt } from "./garden-night-core";
import { nightAt } from "../world/world-core";

const json: unknown = JSON.parse(readFileSync(new URL("../../../../public/assets/hub/voyage/mothlight/garden.json", import.meta.url), "utf8"));
const set = readGarden(json);
/** The author's page at 1536x730. */
const PAGE: PageShape = {
  w: 1536,
  h: 730,
  range: 2308,
  column: { x: 228, w: 1080 },
  stage: { y: 408, h: 161 },
  mid: { y: 1850, h: 175 },
  ground: { y: 2686, h: 352 },
  gap: { left: 746, right: 980, top: 100, bottom: 263 },
};
const WIDE: PageShape = { ...PAGE, w: 1920, h: 1080, range: 2058, column: { x: 420, w: 1080 }, gap: { left: 938, right: 1172, top: 100, bottom: 263 } };
const garden = layoutGarden(set, PAGE, 7, 4);

describe("garden manifest", () => {
  it("takes the packed plates and names what is broken", () => {
    const plates = (json as { plates: Record<string, object> }).plates;
    assert.throws(() => readGarden(null), /encoding/);
    assert.throws(() => readGarden({ encoding: "sqrt", plates: { ...plates, bough: undefined } }), /bough is missing/);
    assert.throws(() => readGarden({ encoding: "sqrt", plates: { ...plates, pier: { ...plates.pier, u: [0, 0, 1, "x"] } } }), /pier is missing/);
    assert.throws(() => readGarden({ encoding: "sqrt", plates: { ...plates, post: { ...plates.post, hook: undefined } } }), /need a hook/);
  });
});

describe("the walk", () => {
  for (const [name, page] of [["author's screen", PAGE], ["full HD", WIDE]] as const) {
    it(`only goes forward and finds each place (${name})`, () => {
      const stops = stopsOf(page);
      assert.ok(stops[0] < stops[1] && stops[1] < stops[2] && stops[2] < stops[3]);
      assert.deepEqual(stops.map((s) => Math.round(walkAt(s, page) * 1e6) / 1e6), [WALK.gate, WALK.lantern, WALK.bough, WALK.meadow]);
      let last = 1;
      for (let s = 0; s <= page.range; s += 11) {
        const z = walkAt(s, page);
        assert.ok(z < last);
        assert.ok(Math.abs(scrollAt(z, page) - s) < 1e-6);
        last = z;
      }
      assert.equal(walkAt(-90, page), WALK.gate);
      assert.equal(walkAt(page.range + 500, page), WALK.meadow);
    });
    it(`always has the horizon and the moon where a reader can see them (${name})`, () => {
      for (let s = 0; s <= page.range; s += 13) {
        const view = viewAt(walkAt(s, page), page);
        assert.ok([...view.eye, ...view.lens, ...Object.values(view.moon)].every(Number.isFinite));
        assert.ok(view.lens[2] > 0.25 && view.lens[2] < 0.75, `horizon ${view.lens[2]} at ${s}`);
        assert.ok(view.moon.y < view.lens[2], `moon under the horizon at ${s}`);
        assert.ok(Math.abs(Math.hypot(...moonDir(view)) - 1) < 1e-9);
      }
    });
  }
  it("survives a page without its windows", () => {
    const bare: PageShape = { ...PAGE, range: 1, stage: { y: 0, h: 0 }, mid: { y: 0, h: 0 }, ground: { y: 0, h: 0 } };
    for (const s of [0, 0.5, 1]) assert.ok(viewAt(walkAt(s, bare), bare).lens.every(Number.isFinite));
  });
  it("goes from the garden to the screen and back", () => {
    const view = viewAt(-12, PAGE);
    const at = placeAt(view, 0.9, 0.8, 4);
    const back = screenAt(view, at);
    assert.ok(back && Math.abs(back.x - 0.9) < 1e-9 && Math.abs(back.y - 0.8) < 1e-9);
    assert.equal(screenAt(view, [0, 1, view.eye[2] + 1]), null);
    assert.equal(soilAhead(view, view.lens[2] - 0.1), null);
    const d = soilAhead(view, 0.9) as number;
    assert.ok(Math.abs(placeAt(view, 1, 0.9, d)[1]) < 1e-9);
  });
  it("has a brook to cross, and a bridge over it", () => {
    for (const side of [-1, 1]) assert.ok(groundY(pathX(BROOK_Z) + side * 1.8, BROOK_Z) < -0.4);
    assert.ok(groundY(pathX(BROOK_Z), BROOK_Z) > 0.3);
    assert.ok(groundY(pathX(-10), -10) > -0.05);
  });
});

describe("the planting", () => {
  it("is the same every time and holds no broken number", () => {
    assert.deepEqual(layoutGarden(set, PAGE, 7, 4).cards, garden.cards);
    assert.ok(garden.cards.every(Number.isFinite) && garden.solid.every(Number.isFinite) && garden.bloomData.every(Number.isFinite));
    assert.equal(garden.cards.length, garden.z.length * STRIDE);
    assert.equal(garden.solid.length, garden.solidDepth.length * STRIDE);
    assert.equal(garden.bloomData.length, garden.blooms.length * BLOOM_STRIDE);
    assert.ok(garden.z.length < 3600, `${garden.z.length} cards`);
  });
  it("is sorted for both passes", () => {
    for (let i = 1; i < garden.z.length; i += 1) assert.ok(garden.z[i] >= garden.z[i - 1]);
    for (let i = 1; i < garden.solidDepth.length; i += 1) assert.ok(garden.solidDepth[i] >= garden.solidDepth[i - 1]);
    assert.equal(garden.bloomRuns.reduce((sum, { count }) => sum + count, 0), garden.blooms.length);
  });
  it("puts the four stories inside the page's column, two on each side of the path", () => {
    for (const page of [PAGE, WIDE]) {
      const view = viewAt(WALK.lantern, page);
      const plants = [0, 1, 2, 3].map((story) => layoutGarden(set, page, 7, 4).blooms.find((bloom) => bloom.story === story && bloom.rank === 0));
      const xs = plants.map((bloom) => (screenAt(view, (bloom as { at: Vec3 }).at) as { x: number }).x * page.h);
      assert.ok(xs.every((x) => x > page.column.x - 20 && x < page.column.x + page.column.w + 20), xs.join(" "));
      for (let i = 1; i < xs.length; i += 1) assert.ok(xs[i] - xs[i - 1] > 90, `flowers too close: ${xs.map(Math.round).join(" ")}`);
      const path = plants.map((bloom) => (bloom as { at: Vec3 }).at[0] - pathX((bloom as { at: Vec3 }).at[2]));
      assert.deepEqual(path.map((x) => x > 0), [false, false, true, true]);
    }
  });
  it("hangs lanterns on the bough and carries one", () => {
    assert.ok(boughAt(garden.bough, pathX(-41)) > 1.6);
    assert.equal(garden.lamps.length, 9);
    const hand = handLantern(set);
    carryHand(hand, [1, 1.4, -5]);
    assert.equal(hand.length, 2 * STRIDE);
    assert.equal(hand[11], ACTOR.hand);
    assert.ok(hand[1] < 1.4 && hand[2 + STRIDE] === -5);
  });
  it("lays stones from the gate to the meadow without gaps in the order", async () => {
    const { data, count, depth } = await layStones(3, -112, async () => {});
    assert.equal(data.length, count * STONE_TEXELS * 4);
    for (let i = 1; i < count; i += 1) assert.ok(depth[i] >= depth[i - 1]);
    for (let i = 0; i < count; i += 1) assert.ok(data.subarray(i * 40 + 8, i * 40 + 40).every((r) => r > 0.02 && r <= 0.6201));
    assert.equal(lowerBound(depth, 1e9), count);
  });
});

describe("the light", () => {
  it("never leaves the garden black, whatever the hour, the weather and the moon", () => {
    for (let hour = 18; hour < 31; hour += 0.5) {
      for (const weather of ["clear", "mist", "rain"] as const) {
        for (let phase = 0; phase < 1; phase += 0.05) {
          const night = gardenNight(nightAt(hour % 24), weather, phase);
          assert.ok(night.moon[1] > 0.3 && night.moon[1] < 2, `${night.moon[1]}`);
          assert.ok([...night.moon, ...night.sky, ...night.phase, ...night.air, night.stars, night.lamps].every((v) => Number.isFinite(v)));
          assert.ok(night.lit > 0.01);
        }
      }
    }
  });
});

describe("the meteor", () => {
  it("falls with its tail behind it, and is not there before or after", () => {
    assert.deepEqual([-1, 0, 1].map((u) => meteorAt(u, 0.5, 0.1)), [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const [x0, y0] = meteorAt(0.3, 0.5, 0.1);
    const [x1, y1, tailX, tailY] = meteorAt(0.6, 0.5, 0.1);
    assert.ok(x1 > x0 && y1 > y0 && tailX < 0 && tailY < 0);
    // The tail lies along the way it came.
    assert.ok(Math.abs(tailX * (y1 - y0) - tailY * (x1 - x0)) < 1e-3);
  });
});

describe("the moths", () => {
  const view = viewAt(WALK.lantern, PAGE);
  const sight = (t: number, hand: Vec3 | null, speed: number): MothSight => ({ t, view, hand, speed, lamps: [{ at: [-1.6, 1.4, -8.5], reach: 0.42 }], flowers: [[0.9, 0.8, -7.4]] });
  const run = (flock: ReturnType<typeof createFlock>, from: number, seconds: number, hand: Vec3 | null, speed: number) => {
    for (let t = from; t < from + seconds; t += 1 / 60) flock.step(sight(t, hand, speed), 1 / 60);
    return from + seconds;
  };
  const HAND: Vec3 = [0.2, 1.3, -5.6];

  it("come to a lantern that is held still, never more than seven, and stay with it", () => {
    const flock = createFlock(13, createRng(3));
    let t = run(flock, 0, 9, HAND, 0);
    assert.ok(flock.tame >= 1, "nobody came");
    t = run(flock, t, 70, HAND, 0);
    assert.ok(flock.tame > 2 && flock.tame <= MAX_TAME, `${flock.tame} tame`);
    const tame = flock.tame;
    run(flock, t, 5, HAND, FRIGHT * 2);
    assert.equal(flock.tame, tame);
  });
  it("keep away while the lantern is swung about", () => {
    const flock = createFlock(13, createRng(3));
    run(flock, 0, 20, HAND, FRIGHT * 1.5);
    assert.equal(flock.tame, 0);
  });
  it("sit on the lantern once they trust it", () => {
    const flock = createFlock(6, createRng(9));
    run(flock, 0, 40, HAND, CALM * 0.2);
    const sitting = flock.moths.filter(({ mode }) => mode === "sit");
    assert.ok(sitting.length > 0);
    for (const { at } of sitting) assert.ok(Math.hypot(at[0] - HAND[0], at[1] - HAND[1], at[2] - HAND[2]) < 0.6);
  });
  it("run errands, vanish on arrival and come back", () => {
    const flock = createFlock(5, createRng(4));
    let t = run(flock, 0, 1, null, 0);
    let landed = 0;
    const sent = flock.send(2, () => ({ seconds: 1, path: () => [0, 1, -8], done: () => (landed += 1) > 0 }));
    assert.equal(sent, 2);
    t = run(flock, t, 1.5, null, 0);
    assert.equal(landed, 2);
    assert.equal(flock.poses().filter(({ alpha }) => alpha === 0).length, 2);
    flock.release([0, 1, -8]);
    flock.release([0, 1, -8]);
    run(flock, t, 0.5, null, 0);
    assert.ok(flock.poses().every(({ alpha }) => alpha > 0));
  });
  it("are there at once in a still picture, wherever the page is scrolled to", () => {
    const flock = createFlock(8, createRng(5));
    for (const z of [-3, -20, -45]) {
      const seen = viewAt(z, PAGE);
      flock.step({ t: 0, view: seen, hand: null, speed: 0, lamps: [], flowers: [] }, 0);
      for (const { at, alpha } of flock.poses()) assert.ok(alpha === 1 && at[2] < seen.eye[2] && at[2] > seen.eye[2] - 11);
    }
  });
  it("always have a pose that can be drawn, moving or still", () => {
    const flock = createFlock(13, createRng(8));
    flock.step(sight(0, null, 0), 0);
    const t = run(flock, 0, 8, HAND, 0.3);
    flock.scatter(HAND, 3);
    run(flock, t, 4, null, 0);
    for (const pose of flock.poses()) {
      assert.ok([...pose.at, ...pose.facing, ...pose.up, pose.fore, pose.hind, pose.bend, pose.wave, pose.alpha].every(Number.isFinite));
      assert.ok(Math.abs(Math.hypot(...pose.facing) - 1) < 1e-6);
    }
  });
});

describe("the air", () => {
  it("never writes past its room and lets pollen settle", () => {
    const air = createAir(createRng(2));
    const out = new Float32Array(30 * SPARK_STRIDE);
    air.puff([0, 0.5, -48], 40, [1, 1, 1]);
    assert.ok(air.busy);
    assert.ok(air.write(out, viewAt(-45, PAGE), 3, [1, 1, 1]) <= 30);
    for (let i = 0; i < 300; i += 1) air.step(1 / 60);
    assert.ok(!air.busy);
    assert.ok(out.every(Number.isFinite));
  });
});
