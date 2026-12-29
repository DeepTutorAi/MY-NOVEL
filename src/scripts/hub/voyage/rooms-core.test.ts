import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { candleAt, doorZ, farthestRoom, FOCAL_CSS, HALF, hitAt, lampAt, openingAt, roomAt, ROOMS, screenAt, stillAt, viewAt, walkAt, type PageShape } from "./rooms-core";

/** The page in two windows, as measured in the browser. */
const LAPTOP: PageShape = { w: 1536, h: 730, range: 2308, mid: 1938, ground: 2758, bar: 78 };
const TALL: PageShape = { w: 1920, h: 1080, range: 2181, mid: 2047, ground: 2940, bar: 78 };
const LEVEL = { x: 0, y: 0 };
const near = (actual: number, expected: number, eps: number, label: string) => assert.ok(Math.abs(actual - expected) <= eps, `${label}: ${actual} is not within ${eps} of ${expected}`);
const steps = (page: PageShape) => Array.from({ length: 201 }, (_, i) => walkAt((i / 200) * page.range, page));

describe("the way through the rooms", () => {
  it("starts before the first doors, reaches the coming stories in autumn and ends before the open country", () => {
    for (const page of [LAPTOP, TALL]) {
      assert.equal(walkAt(0, page), 0);
      assert.equal(roomAt(walkAt(page.mid - page.h / 2, page)), 2);
      const end = walkAt(page.range, page);
      assert.equal(roomAt(end), 3);
      assert.equal(openingAt(3, end), 1);
    }
  });

  it("only ever goes on, and bears a page without a place for the coming stories", () => {
    for (const page of [LAPTOP, TALL, { ...LAPTOP, mid: 0 }, { ...LAPTOP, range: 1 }]) {
      const way = steps(page);
      assert.ok(way.every((z, i) => Number.isFinite(z) && (i === 0 || z >= way[i - 1])));
    }
  });

  it("never leads through a closed door, and shows two rooms at most", () => {
    for (const z of steps(LAPTOP)) {
      const room = roomAt(z);
      if (doorZ(room) - z < 0.6) assert.equal(openingAt(room, z), 1, `door ${room} at ${z}`);
      const last = farthestRoom(z);
      assert.ok(last - room <= 1);
      if (last > room) assert.equal(openingAt(last, z), 0, `door ${last} at ${z}`);
    }
  });

  it("has a still picture for every stretch, in the order of the way", () => {
    const pictures = steps(LAPTOP).map(stillAt);
    assert.deepEqual([...new Set(pictures)], [0, 1, 2, 3, 4]);
    assert.deepEqual(pictures, [...pictures].sort((a, b) => a - b));
  });
});

describe("the eye", () => {
  it("sees the beam behind the top bar in every window", () => {
    for (const page of [LAPTOP, TALL]) {
      const at = screenAt(viewAt(0, page, LEVEL), [0, 2.465, doorZ(0)]);
      near(at?.y ?? NaN, page.bar, 0.5, `beam at ${page.h}`);
    }
  });

  it("sees the mountain in the strip over the footer at the end of the page", () => {
    for (const page of [LAPTOP, TALL]) {
      const view = viewAt(walkAt(page.range, page), page, LEVEL);
      near(view.h / 2 - (0.135 - view.turn[1]) * FOCAL_CSS, page.ground - page.range, 0.5, `mountain at ${page.h}`);
    }
  });

  it("finds the surface behind a point of the window", () => {
    const start = viewAt(0, LAPTOP, LEVEL);
    const door = hitAt(start, 768, 430);
    assert.equal(door.part, "wall");
    assert.equal(door.room, 0);
    near(door.at[2], doorZ(0), 1e-9, "the closed doors");
    assert.equal(hitAt(start, 768, 20).part, "trim");
    const side = hitAt(start, 4, 430);
    assert.deepEqual([side.part, side.at[0], side.face[0]], ["wall", -HALF, 1]);
    assert.equal(hitAt(viewAt(0, TALL, LEVEL), 960, 1060).part, "floor");
    const end = viewAt(walkAt(LAPTOP.range, LAPTOP), LAPTOP, LEVEL);
    assert.equal(hitAt(end, 768, 420).part, "sky");
  });

  it("puts that place back where it was seen", () => {
    for (const z of [0, 2.2, 5, 9.7, 13, 16.6]) {
      const view = viewAt(z, LAPTOP, { x: 0.6, y: -0.3 });
      for (const [x, y] of [[20, 300], [768, 200], [1500, 700], [600, 500]]) {
        const back = screenAt(view, hitAt(view, x, y).at);
        near(back?.x ?? NaN, x, 0.01, `x at ${z}`);
        near(back?.y ?? NaN, y, 0.01, `y at ${z}`);
      }
    }
  });
});

describe("light", () => {
  it("stands inside the rooms: lamps before their doors, the candle between the reader and the next doors", () => {
    for (let room = 0; room < ROOMS; room += 1) {
      for (const side of [-1, 1] as const) {
        const [x, , z] = lampAt(room, side);
        assert.ok(Math.abs(x) < HALF && z < doorZ(room) && z > doorZ(room) - 5.2);
      }
    }
    for (const z of steps(LAPTOP)) {
      const view = viewAt(z, LAPTOP, LEVEL);
      for (const x of [0, 768, 1536]) {
        const candle = candleAt(view, x, 365);
        assert.ok(Math.abs(candle[0]) < HALF && candle[2] > z && candle[2] < doorZ(roomAt(z)) + 0.2, `${candle} at ${z}`);
      }
    }
  });
});
