import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { createRng } from "../../_shared/scene-runtime";
import { createAir } from "./hall-air";
import { BALL_STRIDE, buildBall } from "./hall-ball";
import { createShelfPicker, FLOOR_UP, HALL_PLATES, jointsOf, layoutHall, LEAF_STRIDE, MAX_LEAVES, MAX_LEVELS, MAX_SPARKS, readHall, STRIDE, WALL_TOP, WALL_X } from "./hall-core";
import { hallNight } from "./hall-night-core";
import { nightAt } from "../world/world-core";

const FOLDER = "public/assets/hub/voyage/library/";
const manifest = () => JSON.parse(readFileSync(`${FOLDER}hall.json`, "utf8")) as Record<string, never>;
/** The author's screen, a full HD one, a wide one and the narrowest with this scene: width, page length, stage and mid windows. */
const PAGES = [
  [1536, 3038, 408, 161, 1850, 175],
  [1920, 3261, 408, 238, 1927, 240],
  [2560, 3264, 408, 240, 1930, 240],
  [1024, 2948, 408, 154, 1811, 170],
].map(([width, height, sy, sh, my, mh]) => ({ width, height, stage: { x: 0, y: sy, w: 1080, h: sh }, mid: { x: 0, y: my, w: 1080, h: mh }, heading: { x: 0, y: sy + sh + 18, w: 1080, h: 44 } }));

describe("the hall's plates", () => {
  it("are all in the manifest, inside their sheets, and the sheets are there", () => {
    const set = readHall(manifest());
    for (const name of HALL_PLATES) {
      const [x, y, w, h] = set.plates[name].at;
      assert.ok(x >= 0 && y >= 0 && x + w <= set.size[0] && y + h <= set.size[1], name);
    }
    for (let i = 0; i < set.sheets; i += 1) for (const part of ["", "-light"]) assert.ok(existsSync(`${FOLDER}hall-${i}${part}.avif`), `hall-${i}${part}`);
  });

  it("are refused by name when one is missing", () => {
    const broken = manifest() as unknown as { plates: Record<string, unknown> };
    delete broken.plates.ledge;
    assert.throws(() => readHall(broken), /ledge/);
    assert.throws(() => readHall(null), /hall\.json/);
  });
});

describe("the side walls", () => {
  it("stand on the floor whatever the length of the page", () => {
    for (const height of [2600, 2948, 3038, 3261, 3900, 5200]) {
      const joints = jointsOf(height);
      assert.equal(joints[0], WALL_TOP);
      assert.equal(joints.at(-1), height - FLOOR_UP);
      for (let i = 1; i < joints.length; i += 1) assert.ok(joints[i] - joints[i - 1] > 540, `${height}: ${joints[i] - joints[i - 1]}`);
    }
  });

  it("have shelves without a gap between the joints, out to the edge of the window", () => {
    const set = readHall(manifest());
    const sheet = set.plates.cells;
    const [sx, sy, sw, sh] = sheet.at.map((value, i) => value / set.size[i % 2]);
    for (const page of PAGES) {
      const hall = layoutHall(set, page);
      const shelves: { x: number; y: number; w: number; h: number }[] = [];
      for (let i = 0; i < hall.count; i += 1) {
        const [x, y, w, h, u0, v0, u1] = hall.still.subarray(i * STRIDE, (i + 1) * STRIDE);
        const u = Math.min(u0, u1);
        if (hall.still[i * STRIDE + 8] === sheet.s && u >= sx - 1e-4 && u <= sx + sw && v0 >= sy - 1e-4 && v0 < sy + sh) shelves.push({ x, y, w, h });
      }
      for (const side of [-1, 1]) {
        for (let x = WALL_X + 5; x < page.width / 2; x += 60) {
          const column = shelves.filter((s) => side * x > s.x && side * x < s.x + s.w).sort((a, b) => a.y - b.y);
          for (let k = 0; k + 1 < hall.joints.length; k += 1) {
            for (let y = hall.joints[k] + 45; y < hall.joints[k + 1] - 20; y += 20) assert.ok(column.some((s) => y >= s.y - 0.01 && y <= s.y + s.h + 0.01), `${page.width}: no shelf at ${side * x}, ${y}`);
          }
        }
      }
    }
  });

  it("do not repeat a shelf soon", () => {
    const pick = createShelfPicker(Array.from({ length: 30 }, () => [0, 0, 1, 1, 90, 0]), 5);
    const seen = Array.from({ length: 200 }, () => pick());
    for (let i = 1; i < seen.length; i += 1) assert.ok(!seen.slice(Math.max(0, i - 11), i).includes(seen[i]), `shelf ${seen[i]} at ${i}`);
  });

  it("carry every flame on a lamp the shaders have room for", () => {
    const set = readHall(manifest());
    for (const page of PAGES) {
      const hall = layoutHall(set, page);
      assert.ok(hall.lamps.length <= MAX_LEVELS, `${hall.lamps.length} lamps at ${page.width}`);
      assert.ok(hall.flames.every((flame) => flame.lamp >= 0 && flame.lamp < hall.lamps.length));
      assert.ok(hall.behindBall < hall.behindVolumes && hall.behindVolumes < hall.count);
    }
  });
});

describe("the armillary", () => {
  it("is one closed set of triangles with unit normals", () => {
    const { vertices, indices } = buildBall();
    const count = vertices.length / BALL_STRIDE;
    assert.ok(count < 65536 && indices.every((index) => index < count));
    for (let i = 0; i < count; i += 97) {
      const [x, y, z] = vertices.subarray(i * BALL_STRIDE + 4, i * BALL_STRIDE + 7);
      assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-5);
    }
  });
});

describe("the air", () => {
  const room = { top: 1400, bottom: 2130, aisle: 227, draught: 0 };

  it("always answers a reader, then lets every leaf go", () => {
    const air = createAir(createRng(3));
    for (let i = 0; i < 1800; i += 1) air.step(1 / 60, i / 60, room);
    const before = air.leaves.length;
    air.release(4, 1900, 6);
    assert.equal(air.leaves.length, before + 6);
    const answered = air.leaves.slice(-6);
    for (let i = 0; i < 1200; i += 1) air.step(1 / 60, 30 + i / 60, room);
    assert.ok(answered.every((leaf) => !air.leaves.includes(leaf)));
  });

  it("draws leaves out of the middle and into the side aisles", () => {
    const air = createAir(createRng(9));
    air.release(4, 1900, 6);
    const leaves = [...air.leaves];
    for (let i = 0; i < 240; i += 1) air.step(1 / 60, i / 60, room);
    assert.ok(leaves.filter((leaf) => Math.abs(leaf.x) > 420).length >= 4, leaves.map((leaf) => Math.round(leaf.x)).join(" "));
  });

  it("never outgrows the shaders' lists", () => {
    const air = createAir(createRng(1));
    const leaves = new Float32Array(MAX_LEAVES * LEAF_STRIDE);
    for (let i = 0; i < 600; i += 1) {
      air.release(0, 1800, 6);
      air.puff(0, 1800, 12);
      air.comet({ x: 0, y: 1800 }, { x: 90, y: 1500 }, 1, () => {});
      air.step(1 / 60, i / 60, room);
      assert.ok(air.sparks.length <= MAX_SPARKS);
      assert.ok(air.writeLeaves(leaves, [[0, 0, 0, 1, 1]]) < MAX_LEAVES);
    }
  });

  it("lands every comet once", () => {
    const air = createAir(createRng(2));
    let landed = 0;
    air.comet({ x: 0, y: 1800 }, { x: 90, y: 1500 }, 1, () => (landed += 1));
    for (let i = 0; i < 180; i += 1) air.step(1 / 60, i / 60, room);
    assert.equal(landed, 1);
  });
});

describe("the hall's night", () => {
  it("dims the moon and hides the stars in rain, at every hour", () => {
    for (let hour = 0; hour < 24; hour += 1) {
      const clear = hallNight(nightAt(hour), "clear");
      const rain = hallNight(nightAt(hour), "rain");
      assert.ok(rain.moon[2] < clear.moon[2] && rain.stars < clear.stars, `${hour}`);
      assert.ok([...clear.moon, ...clear.airTop, ...clear.airLow, clear.stars].every((value) => Number.isFinite(value) && value >= 0));
    }
  });
});
