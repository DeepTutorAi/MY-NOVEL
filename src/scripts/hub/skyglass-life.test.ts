import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createRng } from "../_shared/scene-runtime";
import { ringPoint, type CityTower, type Ring } from "./skyglass-core";
import {
  createElevators,
  createFlock,
  createWalkers,
  elevatorY,
  nightLift,
  placeTether,
  residentDensity,
  starAmount,
  stepElevators,
  stepWalkers,
} from "./skyglass-life";

const tower = (x: number, w: number, top: number, layer: 0 | 1 | 2): CityTower => ({ x, w, top, layer, crown: 0, mast: 0 });

describe("skyglass life: the night", () => {
  it("keeps most residents' lights in the evening and few after midnight", () => {
    assert.ok(residentDensity(0.2) > residentDensity(0.45));
    assert.ok(residentDensity(0.45) > residentDensity(0.7));
    assert.ok(residentDensity(1) > residentDensity(0.8), "kitchens light up before dawn");
    for (let n = 0; n <= 1; n += 0.05) assert.ok(residentDensity(n) > 0 && residentDensity(n) < 0.2);
  });

  it("darkens the sky only after the evening and eases it back before dawn", () => {
    assert.equal(nightLift(0.2), 0);
    assert.ok(nightLift(0.75) > 0.55 && nightLift(0.75) <= 0.6);
    assert.ok(nightLift(1) < nightLift(0.8), "the pre-dawn blue returns");
  });

  it("shows a few stars at blue hour and halves them in haze", () => {
    assert.ok(starAmount(0, false) > 0.1 && starAmount(0, false) < 0.2);
    assert.equal(starAmount(1, false), 1);
    assert.equal(starAmount(1, true), 0.5);
  });
});

describe("skyglass life: the tether", () => {
  const ring: Ring = { cx: 720, cy: 300, rx: 760, ry: 250 };
  const towers = [tower(1300, 30, 120, 2), tower(1360, 24, 80, 1), tower(1000, 40, 20, 2), tower(1340, 20, 10, 0)];

  it("lands on the tallest near tower inside the right gutter, under the ring", () => {
    const tether = placeTether(ring, towers, 1260, 1440);
    assert.ok(tether);
    assert.equal(tether.x, 1372);
    assert.equal(tether.crown, 80);
    assert.ok(Math.abs(ringPoint(ring, tether.u).x - tether.x) < 0.5);
  });

  it("has no tether in a narrow gutter or beyond the ring", () => {
    assert.equal(placeTether(ring, towers, 1400, 1440), null);
    assert.equal(placeTether({ ...ring, rx: 400 }, towers, 1260, 1440), null);
  });
});

describe("skyglass life: the people", () => {
  it("moves elevator cabins between floors of their own tower", () => {
    const rng = createRng(4);
    const towers = [tower(100, 20, 40, 2), tower(300, 30, 60, 1), tower(600, 24, 30, 2), tower(640, 20, 20, 1)];
    const list = createElevators(towers, 520, 5, rng);
    assert.equal(list.length, 3, "towers closer than 70 px share no second cabin");
    for (let t = 0; t < 600; t += 0.25) {
      stepElevators(list, t, rng);
      for (const e of list) {
        const y = elevatorY(e, t);
        assert.ok(y >= e.top - 1e-6 && y <= e.bottom + 1e-6, `cabin out of its shaft at ${t}`);
      }
    }
  });

  it("sends walkers across the promenade and lets them rest between crossings", () => {
    const rng = createRng(9);
    const walkers = createWalkers(2, rng);
    let crossings = 0;
    let was = walkers.map((w) => w.walking);
    for (let t = 0; t < 600; t += 0.1) {
      stepWalkers(walkers, 0.1, 100, 900, false, rng);
      walkers.forEach((w, i) => {
        if (was[i] && !w.walking) crossings += 1;
        if (w.walking) assert.ok(w.x > 70 && w.x < 930);
      });
      was = walkers.map((w) => w.walking);
    }
    assert.ok(crossings >= 6, `${crossings} crossings in ten minutes`);
  });

  it("starts no walker while the plaza is out of hours", () => {
    const walkers = createWalkers(2, createRng(1));
    for (let t = 0; t < 120; t += 0.1) stepWalkers(walkers, 0.1, 0, 800, true, createRng(2));
    assert.ok(walkers.every((w) => !w.walking));
  });

  it("keeps the flock inside its unit disc", () => {
    const birds = createFlock(200, createRng(3));
    for (let i = 0; i < 200; i++) assert.ok(Math.hypot(birds[i * 3], birds[i * 3 + 1]) <= 1.0001);
  });
});
