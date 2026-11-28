import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDirector, nightAt, nightClock, pickWeather, worldParams, type DirectorEnv, type WorldEventDef } from "./world-core";

const env = (over: Partial<DirectorEnv> = {}): DirectorEnv => ({
  visible: () => true,
  phase: "late",
  weather: "clear",
  tier: 0,
  ...over,
});

/** Runs a director at 60 fps for `seconds`, returning start times per key. */
function run<K extends string>(defs: readonly WorldEventDef<K>[], seconds: number, at: (t: number) => DirectorEnv, seed = 7, force?: string) {
  const director = createDirector(defs, { seed, force });
  const starts: Record<string, number[]> = {};
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) for (const run of director.step(t, dt, at(t))) (starts[run.key] ??= []).push(t);
  return { director, starts };
}

describe("night clock", () => {
  it("names each part of the night and keeps daytime on the evening look", () => {
    assert.equal(nightAt(17.5).phase, "dusk");
    assert.equal(nightAt(20).phase, "evening");
    assert.equal(nightAt(23).phase, "late");
    assert.equal(nightAt(2).phase, "deep");
    assert.equal(nightAt(4.5).phase, "predawn");
    const noon = nightAt(12);
    assert.equal(noon.daytime, true);
    assert.equal(noon.phase, "evening");
    assert.equal(noon.night, 0.2);
  });

  it("rises from 0 at 17:00 to 1 at 06:00 without a step", () => {
    let last = -1;
    for (let h = 17; h < 30; h += 0.25) {
      const value = nightAt(h % 24).night;
      assert.ok(value >= last - 1e-9, `night falls at ${h}`);
      assert.ok(value - last < 0.05 || last < 0, `night jumps at ${h}`);
      last = value;
    }
    assert.equal(nightAt(17).night, 0);
    assert.ok(Math.abs(nightAt(5.999).night - 1) < 0.01);
  });

  it("reads a date's local time", () => {
    assert.equal(nightClock(new Date(2026, 10, 25, 3, 50)).phase, "deep");
  });
});

describe("daily weather", () => {
  const table = { clear: 5, mist: 3, shower: 2 } as const;

  it("is the same all day and follows the weights over many days", () => {
    assert.equal(pickWeather(table, "firefly", "2026-11-25"), pickWeather(table, "firefly", "2026-11-25"));
    const counts: Record<string, number> = { clear: 0, mist: 0, shower: 0 };
    for (let d = 0; d < 2000; d += 1) counts[pickWeather(table, "firefly", `day-${d}`)] += 1;
    assert.ok(counts.clear > counts.mist && counts.mist > counts.shower, JSON.stringify(counts));
    assert.ok(counts.shower > 250, JSON.stringify(counts));
  });

  it("takes a known override and ignores an unknown one", () => {
    assert.equal(pickWeather(table, "firefly", "2026-11-25", "shower"), "shower");
    assert.equal(pickWeather(table, "firefly", "2026-11-25", "snow"), pickWeather(table, "firefly", "2026-11-25"));
  });
});

describe("event director", () => {
  const boat: WorldEventDef<"boat"> = { key: "boat", everyS: 60, durationS: 10, window: "mid" };

  it("starts an event about as often as its mean while its window is on screen", () => {
    const { starts } = run([boat], 3600, () => env());
    const count = starts.boat?.length ?? 0;
    assert.ok(count >= 30 && count <= 80, `${count} boats in an hour`);
  });

  it("counts only time the window is on screen", () => {
    const { starts } = run([boat], 3600, () => env({ visible: () => false }));
    assert.equal(starts.boat, undefined);
  });

  it("keeps to its phases, weather and tier", () => {
    const def: WorldEventDef<"mist"> = { key: "mist", everyS: 20, durationS: 5, phases: ["deep"], weather: ["mist"], heavy: true };
    assert.equal(run([def], 600, () => env({ phase: "late", weather: "mist" })).starts.mist, undefined);
    assert.equal(run([def], 600, () => env({ phase: "deep", weather: "clear" })).starts.mist, undefined);
    assert.equal(run([def], 600, () => env({ phase: "deep", weather: "mist", tier: 2 })).starts.mist, undefined);
    assert.ok((run([def], 600, () => env({ phase: "deep", weather: "mist" })).starts.mist?.length ?? 0) > 5);
  });

  it("never runs two big events at once", () => {
    const defs: WorldEventDef<"a" | "b">[] = [
      { key: "a", everyS: 15, durationS: 12, big: true },
      { key: "b", everyS: 15, durationS: 12, big: true },
    ];
    const director = createDirector(defs, { seed: 3 });
    const dt = 1 / 30;
    for (let t = 0; t < 900; t += dt) {
      director.step(t, dt, env());
      assert.ok(director.active.length <= 1, `two big events at ${t.toFixed(1)}`);
    }
  });

  it("is the same for the same seed", () => {
    assert.deepEqual(run([boat], 900, () => env(), 11).starts, run([boat], 900, () => env(), 11).starts);
    assert.notDeepEqual(run([boat], 900, () => env(), 11).starts, run([boat], 900, () => env(), 12).starts);
  });

  it("starts a forced event within a second once its window shows", () => {
    const { starts } = run([boat], 5, (t) => env({ visible: () => t > 2 }), 7, "boat");
    assert.ok(starts.boat && starts.boat[0] > 2 && starts.boat[0] < 2.1, JSON.stringify(starts));
  });

  it("reports progress and lets a reader trigger an event", () => {
    const director = createDirector([boat], { seed: 1 });
    assert.equal(director.trigger("boat", 100, env({ visible: () => false })), false);
    assert.equal(director.trigger("boat", 100, env()), true);
    assert.equal(director.trigger("boat", 101, env()), false);
    assert.ok(Math.abs(director.progress("boat", 105) - 0.5) < 1e-9);
    assert.equal(director.progress("boat", 111), -1);
  });
});

describe("world parameters", () => {
  it("reads hour, weather and event and rejects anything else", () => {
    assert.deepEqual(worldParams(new URLSearchParams("hour=3.5&weather=mist&event=boat")), { hour: 3.5, weather: "mist", event: "boat" });
    assert.deepEqual(worldParams(new URLSearchParams("hour=25&weather=<x>&event=")), { hour: null, weather: null, event: null });
  });
});
