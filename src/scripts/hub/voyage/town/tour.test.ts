import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createTour, MELT_S } from "./tour";
import { slotAt, STAY_S, tourAt, type PlaceKey } from "./town-core";

const OPEN: PlaceKey[] = ["bridge", "roofs", "square", "room", "harbour", "hill"];
const slot = slotAt(Date.parse("2026-12-24T20:00:00+07:00") / 1000);
const begin = slot * STAY_S;

function town(options: { loads?: (place: PlaceKey) => boolean; open?: () => PlaceKey[] } = {}) {
  const have = new Set<PlaceKey>();
  const asked: PlaceKey[] = [];
  const deps = {
    open: options.open ?? (() => OPEN),
    ready: (place: PlaceKey) => have.has(place),
    fetch(place: PlaceKey) {
      asked.push(place);
      if (options.loads?.(place) ?? true) have.add(place);
    },
    settle(...places: PlaceKey[]) {
      for (const place of have) if (!places.includes(place)) have.delete(place);
    },
  };
  return { deps, have, asked };
}

describe("the change between places", () => {
  it("stays, then melts slowly into the next place", () => {
    const { deps, have, asked } = town();
    const tour = createTour(begin + 1, deps);
    have.add(tour.first);
    assert.equal(tour.first, tourAt(slot, OPEN));
    assert.deepEqual(tour.at(begin + 40), { place: tour.first, over: null });
    assert.deepEqual(asked, []);
    tour.at(begin + STAY_S - 10);
    const next = tourAt(slot + 1, OPEN);
    assert.deepEqual(asked, [next]);
    assert.equal(tour.at(begin + STAY_S - 1).over, null);
    const start = tour.at(begin + STAY_S + 0.1);
    assert.deepEqual(start, { place: next, over: { place: tour.first, mix: 0 } });
    const half = tour.at(begin + STAY_S + 0.1 + MELT_S / 2);
    assert.ok(half.over && Math.abs(half.over.mix - 0.5) < 0.01);
    assert.deepEqual(tour.at(begin + STAY_S + 1 + MELT_S), { place: next, over: null });
    assert.deepEqual([...have], [next]);
  });

  it("begins with the next place when the stay is nearly over", () => {
    const { deps } = town();
    assert.equal(createTour(begin + STAY_S - 12, deps).first, tourAt(slot + 1, OPEN));
  });

  it("keeps the place on the screen until the next one has arrived", () => {
    const { deps, have } = town({ loads: () => false });
    const tour = createTour(begin + 1, deps);
    have.add(tour.first);
    assert.deepEqual(tour.at(begin + STAY_S + 20), { place: tour.first, over: null });
    const next = tourAt(slot + 1, OPEN);
    have.add(next);
    assert.equal(tour.at(begin + STAY_S + 21).place, next);
  });

  it("goes on without a place that cannot be loaded", () => {
    let open = OPEN;
    const { deps, have } = town({ open: () => open });
    const tour = createTour(begin + 1, deps);
    have.add(tour.first);
    const lost = tourAt(slot + 1, OPEN);
    open = OPEN.filter((place) => place !== lost);
    const later = tour.at(begin + STAY_S + 1);
    assert.notEqual(later.place, lost);
  });

  it("asks for a place again once it is back", () => {
    let open = OPEN;
    const { deps, have, asked } = town({ open: () => open });
    const tour = createTour(begin + 1, deps);
    have.add(tour.first);
    const lost = tourAt(slot + 1, OPEN);
    open = OPEN.filter((place) => place !== lost);
    tour.at(begin + STAY_S - 20);
    assert.ok(!asked.includes(lost));
    open = [...OPEN];
    tour.at(begin + STAY_S - 10);
    assert.equal(asked.at(-1), lost);
  });

  it("finds its way after a long pause", () => {
    const { deps, have } = town();
    const tour = createTour(begin + 1, deps);
    have.add(tour.first);
    tour.at(begin + 2);
    const late = begin + 9 * STAY_S + 5;
    tour.at(late);
    tour.at(late + 0.1);
    assert.deepEqual(tour.at(late + MELT_S + 1), { place: tourAt(slot + 9, OPEN), over: null });
  });
});
