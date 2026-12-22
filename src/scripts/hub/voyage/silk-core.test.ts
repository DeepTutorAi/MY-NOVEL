import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nightAt } from "../world/world-core";
import { buildOrder, canStand, followJourney, journeyAt, layoutSilk, looseEnds, sameForms, silkNight, TURNS, voiceOf, type PageShape } from "./silk-core";
import { buildForm, KOI_BODY } from "./silk-forms";
import { FORM_COUNT, GUIDE_POINTS, LOCK, LOCKS, packLight, POINTS, STRANDS, type BuiltForm } from "./silk-shape";
import { makeForms } from "./silk-maker";
import { createWhale, JOINTS, onWater, seen, WHALE_PX, whalePoint, type Splash, type Whale } from "./silk-whale";
import { WHALE_POINTS, WHALE_STRANDS, whaleBody } from "./silk-whale-body";
import { ANCHORS, clickStar, MAX_THREADS, nearestStar, readThreads, STAR_STRIDE, starCatalogue, starPlace, STARS } from "./silk-stars";

/** The home page on the author's screen. */
const PAGE: PageShape = {
  w: 1536,
  h: 730,
  pageHeight: 3038,
  column: [228, 1308],
  stage: { y: 408, h: 161 },
  mid: { y: 1850, h: 175 },
  rows: [{ y: 641, h: 549 }, { y: 1243, h: 549 }],
  coming: { y: 2082, h: 549 },
};

const build = (form: number, page = PAGE): BuiltForm => {
  const steps = buildForm(form, layoutSilk(page).form);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
};

describe("silk: where the forms belong", () => {
  it("puts every form where its strip or row is in the middle of the window", () => {
    const { homes, end } = layoutSilk(PAGE);
    assert.deepEqual(homes.map(Math.round), [0, 124, 551, 1153, 1573, 1992, 2308]);
    assert.equal(end, 2308);
  });

  it("keeps the forms in order and apart on tall windows, short pages and pages without cards", () => {
    const shapes: PageShape[] = [
      { ...PAGE, w: 1920, h: 1080, column: [420, 1500] },
      { ...PAGE, h: 1400 },
      { ...PAGE, pageHeight: 1500, rows: [], coming: null },
      { ...PAGE, rows: PAGE.rows.slice(0, 1) },
    ];
    for (const shape of shapes) {
      const { homes } = layoutSilk(shape);
      assert.equal(homes.length, FORM_COUNT);
      for (let i = 1; i < homes.length; i += 1) assert.ok(homes[i] > homes[i - 1], `${homes.map(Math.round)}`);
    }
  });

  it("needs new forms for a new window, not for a longer page", () => {
    const { form } = layoutSilk(PAGE);
    assert.ok(sameForms(form, layoutSilk({ ...PAGE, pageHeight: 3300 }).form));
    assert.ok(!sameForms(form, layoutSilk({ ...PAGE, w: 1700, column: [310, 1390] }).form));
  });
});

describe("silk: the way through the forms", () => {
  const { homes, turns } = layoutSilk(PAGE);

  it("stands in a form at its place and is on its way in between", () => {
    homes.forEach((home, i) => assert.equal(journeyAt(home, turns), i));
    const half = journeyAt((turns[2][0] + turns[2][1]) / 2, turns);
    assert.ok(half > 2.4 && half < 2.6);
  });

  it("keeps every pair of figures complete while its row fills the middle of the window", () => {
    // A change needs some way to scroll: up to this many px of it may lie over the edge of a row.
    const over = 45;
    const spans = [
      [2, PAGE.rows[0]],
      [3, PAGE.rows[1]],
      [5, { y: 2082, h: 549 }],
    ] as const;
    for (const [form, { y, h }] of spans) {
      // The last change must be over before the page ends.
      const last = form === 5 ? 105 : over;
      for (let at = y - PAGE.h / 2 + over; at <= y + h - PAGE.h / 2 - last; at += 5) assert.equal(journeyAt(Math.min(at, 2308), turns), form, `form ${form} at ${at}`);
    }
  });

  it("never runs backwards while the reader scrolls down", () => {
    let last = -1;
    for (let y = 0; y <= 2308; y += 7) {
      const at = journeyAt(y, turns);
      assert.ok(at >= last);
      last = at;
    }
  });

  it("waits at the last finished form while the next one is still being made", () => {
    const ready = [true, true, true, false, false, false, false];
    let shown = 0;
    for (let i = 0; i < 600; i += 1) shown = followJourney(shown, 4, ready, 1 / 60, () => false);
    assert.ok(Math.abs(shown - 2) < 0.001);
    assert.ok(canStand(shown < 2 ? shown : 2, ready));
  });

  it("does not wait at a form that has scrolled away with the page", () => {
    const ready = [true, true, false, false, false, false, false];
    let shown = 1;
    for (let i = 0; i < 600; i += 1) shown = followJourney(shown, 5, ready, 1 / 60, (form) => form === 1);
    assert.ok(shown < 0.001);
  });

  it("arrives, and at once when no time passes", () => {
    const ready = Array.from({ length: FORM_COUNT }, () => true);
    let shown = 0;
    for (let i = 0; i < 240; i += 1) shown = followJourney(shown, 3.4, ready, 1 / 60, () => false);
    assert.ok(Math.abs(shown - 3.4) < 0.001);
    assert.equal(followJourney(0, 6, ready, 0, () => false), 6);
  });

  it("builds what the reader looks at first, and everything once", () => {
    assert.deepEqual(buildOrder(0).slice(0, 2), [0, 1]);
    assert.deepEqual(buildOrder(4.8).slice(0, 2), [5, 4]);
    for (const at of [0, 2.5, 6]) assert.deepEqual([...buildOrder(at)].sort(), [0, 1, 2, 3, 4, 5, 6]);
    assert.equal(TURNS.length, FORM_COUNT - 1);
  });
});

describe("silk: cards and forms", () => {
  it("gives every card its side and its forms", () => {
    assert.deepEqual(voiceOf({ kind: "open", x: 400, y: 650 }, 768, PAGE.rows), { forms: [2], side: 0 });
    assert.deepEqual(voiceOf({ kind: "open", x: 1100, y: 1250 }, 768, PAGE.rows), { forms: [3], side: 1 });
    assert.deepEqual(voiceOf({ kind: "upcoming", x: 1100, y: 2090 }, 768, PAGE.rows), { forms: [4, 5], side: 1 });
  });

  it("draws loose ends in as a story is read", () => {
    assert.ok(looseEnds(null, false) > looseEnds(0.5, false));
    assert.equal(looseEnds(0.2, true), 0);
  });

  it("keeps every hour and weather dark and within range", () => {
    for (const hour of [18, 22, 2, 5]) {
      for (const weather of ["clear", "haze", "veil", "storm"] as const) {
        const { stars, haze, veil, tint } = silkNight(nightAt(hour), weather);
        for (const share of [stars, haze, veil]) assert.ok(share >= 0 && share <= 1);
        assert.ok(Math.max(...tint) < 0.05);
      }
    }
  });
});

describe("silk: the forms", () => {
  it("gives every point of every form a place, on both sizes of window", () => {
    for (const page of [PAGE, { ...PAGE, w: 1920, h: 1080, column: [420, 1500] as const }]) {
      for (let form = 0; form < FORM_COUNT; form += 1) {
        const { points, traits, guides } = build(form, page);
        assert.equal(points.length, STRANDS * POINTS * 4);
        assert.equal(guides.length, 2 * LOCKS * GUIDE_POINTS * 2);
        assert.ok(points.every(Number.isFinite), `form ${form}`);
        assert.ok(traits.every(Number.isFinite));
      }
    }
  });

  it("keeps neighbours in a strand close together, so no strand tears", () => {
    for (let form = 0; form < FORM_COUNT; form += 1) {
      const { points } = build(form);
      let longest = 0;
      for (let i = 0; i < STRANDS; i += 7) {
        for (let k = 1; k < POINTS; k += 1) {
          const at = (i * POINTS + k) * 4;
          if (points[at + 3] % 8 < 0.05) continue;
          longest = Math.max(longest, Math.hypot(points[at] - points[at - 4], points[at + 1] - points[at - 3]));
        }
      }
      assert.ok(longest < 70, `form ${form}: ${Math.round(longest)} px`);
    }
  });

  it("has no seam between the stream and the fish", () => {
    const { points } = build(6);
    const k = Math.floor(KOI_BODY * (POINTS - 1));
    for (let i = 0; i < 21 * LOCK; i += 5) {
      const at = (i * POINTS + k) * 4;
      assert.ok(Math.hypot(points[at] - points[at + 4], points[at + 1] - points[at + 5]) < 16);
    }
  });

  it("packs light and tone into one number that can be told apart again", () => {
    for (const [light, tone] of [[0, -1], [1.25, 0], [7.5, 1], [20, 3]] as const) {
      const packed = packLight(light, tone);
      assert.ok(Math.abs((packed % 8) - Math.min(light, 7.9)) < 1e-6);
      assert.ok(Math.abs((Math.floor(packed / 8) - 8) / 7 - Math.min(1, Math.max(-1, tone))) < 0.08);
    }
  });
});

describe("silk: getting the forms built", () => {
  // Node has no Worker, so this is the way the forms are built on the page itself.
  const good = { layout: layoutSilk(PAGE).form, forms: [2] };
  const bad = { layout: null as unknown as typeof good.layout, forms: [2, 3] };
  const settled = () => new Promise((resolve) => setTimeout(resolve, 400));

  it("says once that the forms cannot be built", async () => {
    const errors: unknown[] = [];
    makeForms(bad, () => assert.fail("nothing can be delivered"), (error) => errors.push(error));
    await settled();
    assert.equal(errors.length, 1);
    assert.ok(errors[0] instanceof TypeError);
  });

  it("says nothing after it was stopped, neither a form nor a failure", async () => {
    for (const order of [good, bad]) {
      makeForms(order, () => assert.fail("delivered after stop"), () => assert.fail("failed after stop")).stop();
      await settled();
    }
  });
});

describe("silk: the whale in the pool", () => {
  const CALM = { home: true, calm: true, light: null };
  const dice = (seed: number) => () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const joints = (whale: Whale, axis: number) => Array.from({ length: JOINTS }, (_, i) => whale.spine[i * 4 + axis]);
  const swimFor = (whale: Whale, seconds: number, input = CALM, each?: (at: number) => void) => {
    const seenThere: Splash[] = [];
    for (let i = 0; i < seconds * 60; i += 1) {
      seenThere.push(...whale.step(1 / 60, input));
      each?.(i / 60);
    }
    return seenThere;
  };

  it("has a body without gaps or wild numbers", () => {
    const body = whaleBody();
    assert.equal(body.length, WHALE_STRANDS * WHALE_POINTS * 4);
    assert.ok(body.every(Number.isFinite));
  });

  it("is there within two seconds and never leaves the water between the curtains", () => {
    for (const seed of [1, 2, 3, 4]) {
      const whale = createWhale(dice(seed), Infinity);
      swimFor(whale, 2);
      assert.equal(whale.shown, 1);
      swimFor(whale, 240, CALM, (at) => {
        assert.ok(whale.spine.every(Number.isFinite));
        const middle = seen(whalePoint(whale.spine, 0.45, 0, 0));
        assert.ok(Math.abs(middle.x) < 420, `x ${Math.round(middle.x)} after ${at} s`);
        // The curtains begin about 430 px from the middle: head and tail are never both behind them.
        const ends = [0, JOINTS - 1].map((i) => Math.abs(whale.spine[i * 4]) * (1 + whale.spine[i * 4 + 2] / 1400));
        assert.ok(Math.min(...ends) < 430, `ends ${ends.map(Math.round)} after ${at} s`);
        assert.ok(middle.y > -22 && middle.y < 88, `y ${Math.round(middle.y)} after ${at} s`);
      });
      assert.equal(whale.mode, "swim");
    }
  });

  it("dives with its flukes over the water when the reader scrolls on, and comes back", () => {
    const whale = createWhale(dice(5), Infinity);
    swimFor(whale, 3);
    let highest = -Infinity;
    const splashes = swimFor(whale, 5, { ...CALM, home: false }, () => (highest = Math.max(highest, joints(whale, 1)[JOINTS - 1])));
    assert.equal(whale.mode, "away");
    assert.equal(whale.shown, 0);
    assert.ok(highest > 30, `flukes ${Math.round(highest)} px over the water`);
    assert.ok(splashes.some(({ kind }) => kind === "ring") && splashes.some(({ kind }) => kind === "drops"));
    swimFor(whale, 4);
    assert.equal(whale.shown, 1);
  });

  it("comes up where it is called and breathes there", () => {
    for (const [x, y] of [[-300, 10], [240, -20], [20, 0]]) {
      const whale = createWhale(dice(6), Infinity);
      swimFor(whale, 3);
      const place = onWater(x, y);
      whale.call(place.x, place.z);
      const breath = swimFor(whale, 5).find(({ kind }) => kind === "breath");
      assert.ok(breath, `called to ${x}`);
      assert.ok(Math.abs(seen(breath).x - x) < 120, `breathed at ${Math.round(seen(breath).x)}, called to ${x}`);
    }
  });

  it("leaps once, all of it out of the water, and only while nobody is busy", () => {
    const whale = createWhale(dice(7), 5);
    swimFor(whale, 30, { ...CALM, calm: false }, () => assert.notEqual(whale.mode, "leap"));
    let whole = false;
    let leaps = 0;
    let before = whale.mode;
    swimFor(whale, 90, CALM, () => {
      if (whale.mode === "leap" && before !== "leap") leaps += 1;
      before = whale.mode;
      whole ||= Math.min(...joints(whale, 1)) > 0;
    });
    assert.equal(leaps, 1);
    assert.ok(whole);
  });

  it("rests in one and the same pose while the scene stands still", () => {
    const [a, b] = [createWhale(dice(8), Infinity), createWhale(dice(9), Infinity)];
    swimFor(a, 11);
    a.rest(true);
    b.rest(true);
    assert.deepEqual([...a.spine], [...b.spine]);
    assert.equal(a.shown, 1);
    a.rest(false);
    assert.equal(a.shown, 0);
    assert.ok(Math.abs(joints(b, 0)[0] - joints(b, 0)[JOINTS - 1]) < WHALE_PX * 1.1);
  });
});

describe("silk: the reader's own stars", () => {
  const stars = starCatalogue();

  it("has a fixed catalogue whose first stars can be tied", () => {
    assert.equal(stars.length, STARS * STAR_STRIDE);
    assert.deepEqual(stars, starCatalogue());
    const view = { w: 1536, h: 730, down: 0 };
    const at = starPlace(stars, 5, view);
    assert.equal(nearestStar(stars, view, at.x + 2, at.y - 2, 20), 5);
    assert.equal(nearestStar(stars, view, at.x, at.y, 4, 5), -1);
  });

  it("keeps a figure on the same stars in another window", () => {
    const a = starPlace(stars, 40, { w: 1536, h: 730, down: 0.3 });
    const b = starPlace(stars, 40, { w: 1920, h: 1080, down: 0.3 });
    assert.ok(Math.abs(a.x / 1536 - b.x / 1920) < 1e-6 && Math.abs(a.y / 730 - b.y / 1080) < 1e-6);
  });

  it("ties stars one after the other, and undoes the threads of a star clicked by itself", () => {
    let sky = clickStar({ threads: [], held: -1 }, 3);
    assert.equal(sky.held, 3);
    sky = clickStar(sky, 9);
    sky = clickStar(sky, 12);
    assert.deepEqual(sky.threads, [[3, 9], [9, 12]]);
    sky = clickStar(sky, 12);
    assert.equal(sky.held, -1);
    sky = clickStar(sky, 9);
    assert.deepEqual(sky, { threads: [], held: -1 });
  });

  it("never ties the same two stars twice and holds a limited number of threads", () => {
    let sky = { threads: [] as readonly (readonly [number, number])[], held: 0 };
    for (let i = 1; i < 60; i += 1) sky = clickStar(sky, i);
    assert.equal(sky.threads.length, MAX_THREADS);
    assert.deepEqual(sky.threads.at(-1), [58, 59]);
    const again = clickStar({ threads: [[1, 2]], held: 2 }, 1);
    assert.equal(again.threads.length, 1);
  });

  it("reads only what it could have written itself", () => {
    assert.deepEqual(readThreads(null), []);
    assert.deepEqual(readThreads("{oops"), []);
    assert.deepEqual(readThreads('{"a":1}'), []);
    assert.deepEqual(readThreads(JSON.stringify([[1, 2], [2, 1], [3, 3], [4, ANCHORS], [5, -1], [6, 7.5], ["8", 9], [10, 11, 12], null, [12, 13]])), [[1, 2], [12, 13]]);
    assert.equal(readThreads(JSON.stringify(Array.from({ length: 90 }, (_, i) => [i, i + 1]))).length, MAX_THREADS);
  });
});
