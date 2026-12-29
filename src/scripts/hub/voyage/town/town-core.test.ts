import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chance, CIRCUIT, circuitOn, CLIMB_S, crowd, interest, isFireworks, lampWalk, momentAt, moonAt, nightOf, PEOPLE, PLACES, scarfLeft,
  rocketsAt, slotAt, snowman, STAY_S, tourAt, TRAM_EVERY_S, tramAt, weatherAt, whereIs, type PlaceKey,
} from "./town-core";

const at = (thai: string) => momentAt(Date.parse(`${thai}+07:00`));
const HOUR = 3600e3;
const season = (step: number) => {
  const from = Date.parse("2026-12-15T00:00:00+07:00");
  const to = Date.parse("2027-01-03T00:00:00+07:00");
  return Array.from({ length: Math.floor((to - from) / step) }, (_, i) => momentAt(from + i * step));
};

describe("the town's clock", () => {
  it("reads Thai time whatever the machine's own zone is", () => {
    const m = momentAt(Date.UTC(2026, 11, 24, 17, 30));
    assert.deepEqual([m.month, m.date, m.hour, m.when], [12, 25, 0.5, "night"]);
  });

  it("parts the day into morning, evening and night", () => {
    const whens = ["05:59", "06:00", "15:59", "16:00", "18:59", "19:00"].map((time) => at(`2026-12-20T${time}:00`).when);
    assert.deepEqual(whens, ["night", "morning", "morning", "evening", "evening", "night"]);
  });

  it("gives the same chance for the same keys and spreads it", () => {
    assert.equal(chance(5, 6, 7), chance(5, 6, 7));
    const many = Array.from({ length: 4000 }, (_, i) => chance(i, 3));
    const mean = many.reduce((a, b) => a + b, 0) / many.length;
    assert.ok(Math.abs(mean - 0.5) < 0.02, String(mean));
    assert.ok(many.every((v) => v >= 0 && v < 1));
  });
});

describe("the people", () => {
  it("has a plan for everyone that begins at midnight and only moves forward", () => {
    for (const m of season(24 * HOUR)) {
      for (const who of PEOPLE) {
        let hour = 0;
        for (let guard = 0; guard < 30 && hour < 24; guard++) {
          const post = whereIs(who, { ...m, hour });
          assert.ok(post.from <= hour && post.to > hour, `${who} on ${m.month}/${m.date} at ${hour}`);
          assert.ok(post.place === null || PLACES.includes(post.place));
          hour = post.to;
        }
        assert.equal(hour, 24, who);
      }
    }
  });

  it("lets the old man leave in the morning, come back towards evening and sleep before midnight", () => {
    for (const m of season(24 * HOUR)) {
      const post = (hour: number) => whereIs("grandpa", { ...m, hour });
      assert.notEqual(post(9.5).place, "bridge");
      assert.equal(post(17.9).place, "bridge");
      if (m.date !== 24 && m.date !== 31) assert.deepEqual([post(22).place, post(22).act], ["bridge", "sleep"]);
      assert.deepEqual([post(4).place, post(4).act], ["bridge", "sleep"]);
    }
  });

  it("changes his nights: some asleep, some by the fire, some in company, and never alone at Christmas", () => {
    const kinds = new Set(Array.from({ length: 19 }, (_, i) => nightOf(at("2026-12-15T12:00:00").day + i)));
    assert.deepEqual([...kinds].sort(), ["company", "fire", "sleep"]);
    for (const date of ["12-24", "12-25", "12-31"]) assert.equal(nightOf(at(`2026-${date}T20:00:00`).day), "company");
  });

  it("brings the visitor only on nights of company, at the same time as the old man is awake", () => {
    for (const m of season(HOUR / 2)) {
      if (whereIs("driver", m).act !== "company") continue;
      assert.equal(whereIs("grandpa", m).place, whereIs("driver", m).place ?? "bridge", `${m.month}/${m.date} ${m.hour}`);
    }
  });

  it("gathers the town on the bank before the new year", () => {
    assert.equal(whereIs("grandpa", at("2026-12-31T23:30:00")).place, "quay");
    for (const who of ["driver", "girl", "kid"] as const) assert.equal(whereIs(who, at("2027-01-01T00:05:00")).place, "quay", who);
    assert.equal(whereIs("baker", at("2026-12-31T23:30:00")).place, "quay");
  });

  it("empties the streets in the small hours", () => {
    assert.equal(crowd(at("2026-12-22T03:30:00")), 0);
    assert.ok(crowd(at("2026-12-22T19:00:00")) > 0.8);
  });

  it("builds the snowman during the day and leaves the scarf at night", () => {
    const day = Array.from({ length: 24 }, (_, hour) => snowman(at(`2026-12-20T${String(hour).padStart(2, "0")}:59:00`)));
    assert.equal(day[23], 3);
    for (let hour = 8; hour < 24; hour++) assert.ok(day[hour] >= day[hour - 1], `${hour}: ${day}`);
    const nights = season(24 * HOUR).map((m) => scarfLeft({ ...m, hour: 22 }));
    assert.ok(nights.some(Boolean) && nights.some((left) => !left));
    assert.ok(season(HOUR).every((m) => !scarfLeft(m) || m.hour >= 18.9 || m.hour < 6.15));
  });
});

describe("the lamps", () => {
  const homes = (m: ReturnType<typeof at>) => Array.from({ length: 180 }, (_, i) => circuitOn(i + 1, m, "roofs")).filter(Boolean).length / 180;

  it("fills the windows in the evening and empties them by night and day", () => {
    assert.ok(homes(at("2026-12-22T20:00:00")) > 0.6);
    assert.ok(homes(at("2026-12-22T03:00:00")) < 0.12);
    assert.ok(homes(at("2026-12-22T12:00:00")) < 0.06);
  });

  it("lights the street before dark, one lamp after another, and puts it out at dawn", () => {
    for (const place of PLACES) {
      assert.equal(circuitOn(CIRCUIT.street, at("2026-12-22T18:00:00"), place), true, place);
      assert.equal(circuitOn(CIRCUIT.street, at("2026-12-22T12:00:00"), place), false, place);
      assert.equal(circuitOn(CIRCUIT.street, at("2026-12-22T05:00:00"), place), true, place);
    }
    const moments = Array.from({ length: 3600 }, (_, s) => momentAt(Date.parse("2026-12-22T17:00:00+07:00") + s * 1000));
    const lit = (m: ReturnType<typeof at>) => Array.from({ length: 10 }, (_, n) => circuitOn(CIRCUIT.lamps + n, m, "square")).filter(Boolean).length;
    let before = lit(moments[0]);
    assert.equal(before, 0);
    for (const m of moments) {
      const now = lit(m);
      assert.ok(now === before || now === before + 1);
      before = now;
    }
    assert.equal(before, 10);
    assert.ok(moments.some((m) => lampWalk("square", m) !== null));
  });
});

describe("weather, sky and tram", () => {
  it("snows on Christmas Eve, now and then on other days, and leaves the first minutes of the year clear", () => {
    assert.ok(weatherAt(at("2026-12-24T22:00:00")).snow >= 0.45);
    const all = season(HOUR).map((m) => weatherAt(m).snow);
    assert.ok(all.some((snow) => snow === 0) && all.some((snow) => snow > 0.8));
    assert.ok(all.every((snow) => snow >= 0 && snow <= 1));
    assert.ok(weatherAt(at("2027-01-01T00:05:00")).snow <= 0.15);
  });

  it("shows fireworks for the turn of the year only", () => {
    const shown = season(60e3).filter(isFireworks);
    assert.ok(shown.length >= 17 && shown.length <= 20, String(shown.length));
    assert.ok(shown.every((m) => (m.month === 1 && m.date === 1) || (m.month === 12 && m.date === 31)));
  });

  it("opens the first rocket on the stroke of midnight and lets the last one finish", () => {
    const midnight = Date.parse("2027-01-01T00:00:00+07:00");
    const inAir = (s: number) => rocketsAt(momentAt(midnight + s * 1000));
    for (let s = -20; s < 0; s += 0.05) assert.ok(inAir(s).every(({ age }) => age < CLIMB_S), `open ${-s} s early`);
    assert.ok(inAir(1.5).some(({ age }) => age >= CLIMB_S), "one is open soon after midnight");
    const end = 0.3 * 3600;
    assert.ok(inAir(end + 1).length > 0 && inAir(end + 6).length === 0);
    for (let s = 0; s < 30; s += 0.1) assert.ok(inAir(end + s).every(({ age }) => age >= s - 0.01), "none goes up after the end");
  });

  it("knows the real moon: full on 24 December 2026, new on 7 January 2027", () => {
    const full = moonAt(at("2026-12-24T23:00:00"));
    assert.ok(full && Math.abs(full.phase - 0.5) < 0.05, String(full?.phase));
    const dark = moonAt(at("2027-01-08T12:00:00"));
    assert.ok(dark && Math.min(dark.phase, 1 - dark.phase) < 0.05, String(dark?.phase));
  });

  it("runs the tram by day, rests it in the small hours and never cuts a run short", () => {
    assert.equal(tramAt(at("2026-12-22T03:00:00")), null);
    assert.ok(tramAt(at("2026-12-22T18:00:00")));
    let before = tramAt(at("2026-12-22T00:00:00"));
    const from = Date.parse("2026-12-22T00:00:00+07:00");
    for (let s = 1; s < 6 * 3600; s++) {
      const now = tramAt(momentAt(from + s * 1000));
      if (before && !now) assert.ok(before.s > TRAM_EVERY_S - 1.5, `cut at ${before.s}`);
      if (!before && now) assert.ok(now.s < 1.5, `begins at ${now.s}`);
      before = now;
    }
  });
});

describe("the tour", () => {
  const start = slotAt(Date.parse("2026-12-26T18:00:00+07:00") / 1000);

  it("is the same for every reader and stays long in each place", () => {
    assert.ok(STAY_S >= 90);
    assert.equal(tourAt(start + 7), tourAt(start + 7));
  });

  it("does not come back to a place too soon and shows every place within an evening", () => {
    const seen = Array.from({ length: 96 }, (_, i) => tourAt(start + i));
    for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1], `slot ${i}`);
    assert.equal(new Set(seen).size, PLACES.length);
  });

  it("works with the places that are open", () => {
    const some: PlaceKey[] = ["bridge", "roofs"];
    const seen = Array.from({ length: 8 }, (_, i) => tourAt(start + i, some));
    for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
    assert.equal(tourAt(start, ["room"]), "room");
  });

  it("keeps its appointments: the train of Christmas Eve and the bank at the turn of the year", () => {
    const shown = (thai: string) => tourAt(slotAt(Date.parse(`${thai}+07:00`) / 1000));
    assert.equal(shown("2026-12-24T19:00:30"), "station");
    for (const moment of ["2026-12-31T23:59:00", "2027-01-01T00:00:05", "2027-01-01T00:01:00", "2027-12-31T23:59:59"]) assert.equal(shown(moment), "quay", moment);
  });

  it("lets nobody leave the fire at midnight on Christmas Eve", () => {
    const from = Date.parse("2026-12-24T22:40:00+07:00");
    for (let s = 0; s < 3 * 3600; s += 60) {
      const m = momentAt(from + s * 1000);
      for (const who of ["grandpa", "driver"] as const) assert.equal(whereIs(who, m).act, "company", `${who} at ${m.hour.toFixed(2)}`);
    }
  });

  it("likes places where something happens", () => {
    assert.ok(interest("bridge", at("2026-12-25T00:40:00")) > interest("harbour", at("2026-12-25T00:40:00")));
  });
});
