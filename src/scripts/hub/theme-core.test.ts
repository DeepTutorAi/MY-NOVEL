import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, it } from "node:test";

import { HUB_THEME_COPY } from "../../data/hub/themes";
import {
  HUB_FALLBACK,
  HUB_THEMES,
  MOTION_KEY,
  OVERRIDE_KEY,
  ROTATION_EPOCHS,
  V1_KEY,
  SEASON_KEY,
  lowerFirst,
  resolveTheme,
  seasonOpen,
  seasonRow,
  themeByKey,
  weeklyTheme,
} from "./theme-core.mjs";

const at = (iso: string) => Date.parse(iso);
const NOW = at("2026-11-18T12:00:00+07:00");
const ICT_MS = 7 * 60 * 60 * 1000;

// Epochs that have started must never change. Step C may move an unstarted
// epoch; it then updates this list in the same change.
const FROZEN_EPOCHS = [
  { from: "2026-01-05T07:00:00+07:00", order: ["constellation", "mothlight", "firefly", "pages-stars"] },
  { from: "2026-11-23T07:00:00+07:00", order: ["pages-stars", "skyglass", "constellation", "mothlight", "firefly"] },
  { from: "2027-01-04T07:00:00+07:00", order: ["fusuma", "pages-stars", "skyglass", "constellation", "mothlight", "firefly"] },
];

describe("hub theme registry", () => {
  it("lists the seven themes in picker order with unique keys, binds and containers", () => {
    assert.deepEqual(
      HUB_THEMES.map((row) => row.key),
      ["xmas", "fusuma", "pages-stars", "skyglass", "constellation", "mothlight", "firefly"],
    );
    for (const field of ["key", "bind", "container"] as const) {
      assert.equal(new Set(HUB_THEMES.map((row) => row[field])).size, HUB_THEMES.length, field);
    }
    for (const row of HUB_THEMES) {
      assert.equal(row.container, `${row.key}-bg-container`);
      assert.match(row.themeColor, /^#[0-9a-f]{6}$/);
    }
  });

  it("keeps the legacy key and bind pairs", () => {
    const pairs = Object.fromEntries(HUB_THEMES.map((row) => [row.key, row.bind]));
    assert.equal(pairs["constellation"], "DynamicCityBg");
    assert.equal(pairs["mothlight"], "MothlightBg");
    assert.equal(pairs["firefly"], "FireflyBg");
    assert.equal(pairs["pages-stars"], "PagesStarsBg");
    assert.equal(pairs["skyglass"], "SkyglassBg");
    assert.equal(pairs["xmas"], "XmasBg");
    assert.equal(pairs["fusuma"], "FusumaBg");
  });

  it("exposes the storage keys and fallback", () => {
    assert.equal(OVERRIDE_KEY, "piichan-novels:theme-override");
    assert.equal(SEASON_KEY, "piichan-novels:season-theme");
    assert.equal(MOTION_KEY, "piichan-novels:hub-motion");
    assert.equal(HUB_FALLBACK, "pages-stars");
    assert.ok(themeByKey(HUB_FALLBACK)?.enabled);
  });

  it("lowerFirst lowers only the first letter", () => {
    assert.equal(lowerFirst("DynamicCityBg"), "dynamicCityBg");
    assert.equal(lowerFirst("PagesStarsBg"), "pagesStarsBg");
    assert.equal(lowerFirst(""), "");
  });

  it("themeByKey returns the row or null", () => {
    assert.equal(themeByKey("mothlight")?.bind, "MothlightBg");
    for (const bad of ["", "sky", "Mothlight", "__proto__", "toString", null, undefined, 3]) {
      assert.equal(themeByKey(bad), null, String(bad));
    }
  });
});

describe("rotation epochs", () => {
  it("start on a Monday at 07:00 +07:00 and strictly increase", () => {
    let previous = -Infinity;
    for (const epoch of ROTATION_EPOCHS) {
      assert.match(epoch.from, /T07:00:00\+07:00$/);
      const ms = Date.parse(epoch.from);
      const local = new Date(ms + ICT_MS);
      assert.equal(local.getUTCDay(), 1, epoch.from);
      assert.equal(local.getUTCHours(), 7, epoch.from);
      assert.equal(local.getUTCMinutes() + local.getUTCSeconds() + local.getUTCMilliseconds(), 0, epoch.from);
      assert.ok(ms > previous, `${epoch.from} must follow the previous epoch`);
      previous = ms;
    }
  });

  it("only rotate known, enabled keys that are open all year, each once per epoch", () => {
    for (const epoch of ROTATION_EPOCHS) {
      assert.ok(epoch.order.length > 0);
      assert.equal(new Set(epoch.order).size, epoch.order.length, epoch.from);
      for (const key of epoch.order) {
        assert.ok(themeByKey(key)?.enabled, `${key} in ${epoch.from}`);
        assert.equal(themeByKey(key)?.season, undefined, `${key} in ${epoch.from}`);
      }
    }
  });

  it("never change once started (snapshot)", () => {
    const started = ROTATION_EPOCHS.filter((epoch) => Date.parse(epoch.from) <= Date.now());
    assert.ok(started.length <= FROZEN_EPOCHS.length, "a started epoch is missing from FROZEN_EPOCHS");
    started.forEach((epoch, index) => assert.deepEqual(epoch, FROZEN_EPOCHS[index]));
  });
});

describe("weeklyTheme", () => {
  it("matches the pinned dates", () => {
    assert.equal(weeklyTheme(at("2026-11-18T12:00:00+07:00")), "mothlight");
    assert.equal(weeklyTheme(at("2026-11-23T06:59:59+07:00")), "mothlight");
    assert.equal(weeklyTheme(at("2026-11-23T07:00:00+07:00")), "pages-stars");
    assert.equal(weeklyTheme(at("2026-11-30T07:00:00+07:00")), "skyglass");
    assert.equal(weeklyTheme(at("2027-01-04T06:59:59+07:00")), "pages-stars");
    assert.equal(weeklyTheme(at("2027-01-04T07:00:00+07:00")), "fusuma");
    assert.equal(weeklyTheme(at("2027-01-11T07:00:00+07:00")), "pages-stars");
  });

  it("matches the legacy switcher for every week of the first epoch", () => {
    const legacy = ["constellation", "mothlight", "firefly", "pages-stars"];
    const start = at("2026-01-05T07:00:00+07:00");
    const week = 7 * 24 * 60 * 60 * 1000;
    for (let n = 0; n < 46; n++) {
      assert.equal(weeklyTheme(start + n * week), legacy[n % 4], `week ${n}`);
      assert.equal(weeklyTheme(start + n * week + week - 1), legacy[n % 4], `end of week ${n}`);
    }
  });

  it("uses the first order before the first epoch and the fallback for bad input", () => {
    assert.equal(weeklyTheme(at("2025-12-31T00:00:00+07:00")), "constellation");
    assert.equal(weeklyTheme(Number.NaN), HUB_FALLBACK);
    assert.equal(weeklyTheme(Number.POSITIVE_INFINITY), HUB_FALLBACK);
    assert.equal(weeklyTheme(NOW, []), HUB_FALLBACK);
  });

  it("rotates a custom epoch list", () => {
    const epochs = [{ from: "2030-01-07T07:00:00+07:00", order: ["firefly", "skyglass"] as const }];
    assert.equal(weeklyTheme(at("2030-01-07T07:00:00+07:00"), epochs), "firefly");
    assert.equal(weeklyTheme(at("2030-01-14T07:00:00+07:00"), epochs), "skyglass");
    assert.equal(weeklyTheme(at("2030-01-21T07:00:00+07:00"), epochs), "firefly");
  });
});

describe("resolveTheme", () => {
  it("prefers a known ?theme= value without touching the stored override", () => {
    assert.deepEqual(resolveTheme({ param: "firefly", stored: "skyglass", session: null, nowMs: NOW }), {
      key: "firefly",
      source: "param",
      invalidStored: false,
    });
    assert.deepEqual(resolveTheme({ param: "firefly", stored: null, nowMs: NOW }), {
      key: "firefly",
      source: "param",
      invalidStored: false,
    });
  });

  it("ignores an unknown ?theme= value", () => {
    for (const param of ["sky", "", "FIREFLY", "auto"]) {
      assert.deepEqual(resolveTheme({ param, stored: null, session: null, nowMs: NOW }), {
        key: "mothlight",
        source: "weekly",
        invalidStored: false,
      });
    }
  });

  it("uses a stored enabled key", () => {
    assert.deepEqual(resolveTheme({ param: null, stored: "constellation", session: "firefly", nowMs: NOW }), {
      key: "constellation",
      source: "stored",
      invalidStored: false,
    });
  });

  it("reports an invalid stored value so the caller removes it", () => {
    for (const stored of ["orbit", "", "Pages-Stars"]) {
      assert.deepEqual(resolveTheme({ param: null, stored, session: null, nowMs: NOW }), {
        key: "mothlight",
        source: "weekly",
        invalidStored: true,
      });
    }
    assert.equal(resolveTheme({ param: "firefly", stored: "orbit", nowMs: NOW }).invalidStored, true);
  });

  it("falls back to the in-memory session override, then to the week", () => {
    assert.deepEqual(resolveTheme({ param: null, stored: null, session: "skyglass", nowMs: NOW }), {
      key: "skyglass",
      source: "session",
      invalidStored: false,
    });
    assert.deepEqual(resolveTheme({ param: null, stored: null, session: "nope", nowMs: NOW }), {
      key: "mothlight",
      source: "weekly",
      invalidStored: false,
    });
    assert.deepEqual(resolveTheme({ nowMs: at("2026-11-23T07:00:00+07:00") }), {
      key: "pages-stars",
      source: "weekly",
      invalidStored: false,
    });
  });
});

describe("season", () => {
  const xmas = HUB_THEMES[0];
  const EDGES: readonly [iso: string, open: boolean][] = [
    ["2026-12-14T23:59:59+07:00", false],
    ["2026-12-15T00:00:00+07:00", true],
    ["2026-12-25T12:00:00+07:00", true],
    ["2026-12-31T23:59:59+07:00", true],
    ["2027-01-01T00:00:00+07:00", true],
    ["2027-01-02T23:59:59+07:00", true],
    ["2027-01-03T00:00:00+07:00", false],
    ["2027-06-15T12:00:00+07:00", false],
    ["2027-12-14T23:59:59+07:00", false],
    ["2027-12-15T00:00:00+07:00", true],
  ];

  it("runs from 15 December to 2 January in Thai time, to the second, every year", () => {
    assert.deepEqual(xmas.season, ["12-15", "01-02"]);
    for (const [iso, open] of EDGES) {
      assert.equal(seasonOpen(xmas, at(iso)), open, iso);
      assert.equal(seasonRow(at(iso))?.key ?? null, open ? "xmas" : null, iso);
    }
  });

  it("reads the clock the same way in every time zone", () => {
    const zone = process.env.TZ;
    try {
      for (const tz of ["Pacific/Honolulu", "Pacific/Kiritimati", "UTC"]) {
        process.env.TZ = tz;
        for (const [iso, open] of EDGES) assert.equal(seasonOpen(xmas, at(iso)), open, `${iso} in ${tz}`);
      }
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });

  it("handles a season inside one year, and leaves a theme without one open", () => {
    const spring = { ...xmas, season: ["04-01", "04-15"] as const };
    assert.equal(seasonOpen(spring, at("2027-04-15T23:59:59+07:00")), true);
    assert.equal(seasonOpen(spring, at("2027-04-16T00:00:00+07:00")), false);
    assert.equal(seasonOpen(spring, at("2027-01-01T00:00:00+07:00")), false);
    for (const row of HUB_THEMES.slice(1)) assert.equal(seasonOpen(row, Number.NaN), true, row.key);
    assert.equal(seasonOpen(xmas, Number.NaN), false);
  });
});

describe("resolveTheme and the season", () => {
  const IN = at("2026-12-25T12:00:00+07:00");
  const AFTER = at("2027-01-03T00:00:00+07:00");
  const pick = (input: Omit<Parameters<typeof resolveTheme>[0], "nowMs">, nowMs: number) => {
    const { key, source } = resolveTheme({ ...input, nowMs });
    return `${key} ${source}`;
  };

  it("gives the season to a reader on automatic, and the week again afterwards", () => {
    assert.equal(pick({}, IN), "xmas season");
    assert.equal(pick({}, AFTER), `${weeklyTheme(AFTER)} weekly`);
  });

  it("no route reaches the theme out of season", () => {
    for (const nowMs of [at("2026-12-14T23:59:59+07:00"), AFTER]) {
      const weekly = `${weeklyTheme(nowMs)} weekly`;
      assert.equal(pick({ param: "xmas" }, nowMs), weekly);
      assert.equal(pick({ stored: "xmas" }, nowMs), weekly);
      assert.equal(pick({ seasonal: "xmas" }, nowMs), weekly);
      assert.equal(pick({ session: "xmas" }, nowMs), weekly);
      assert.equal(pick({ param: "xmas", stored: "firefly" }, nowMs), "firefly stored");
    }
  });

  it("in season it opens by ?theme= and by its own key, never by the ordinary override", () => {
    assert.equal(pick({ param: "xmas", stored: "firefly" }, IN), "xmas param");
    assert.equal(pick({ param: "skyglass", seasonal: "xmas" }, IN), "skyglass param");
    assert.equal(pick({ seasonal: "xmas" }, IN), "xmas stored");
    assert.equal(resolveTheme({ stored: "xmas", nowMs: IN }).invalidStored, true);
    assert.equal(pick({ seasonal: "firefly", stored: "skyglass" }, IN), "skyglass stored");
  });

  it("a reader who chose another theme keeps it, from storage or from the session", () => {
    assert.equal(pick({ stored: "firefly" }, IN), "firefly stored");
    assert.equal(pick({ session: "firefly" }, IN), "firefly session");
  });

  it("the earlier choice comes back by itself after the season", () => {
    const chosen = { stored: "firefly", seasonal: "xmas" };
    assert.equal(pick(chosen, IN), "xmas stored");
    assert.equal(pick(chosen, AFTER), "firefly stored");
    assert.equal(resolveTheme({ ...chosen, nowMs: AFTER }).invalidStored, false);
    const blocked = { session: "firefly", seasonal: "xmas" };
    assert.equal(pick(blocked, IN), "xmas stored");
    assert.equal(pick(blocked, AFTER), "firefly session");
  });
});

describe("head bridge", () => {
  const front = readFileSync(new URL("../../components/_shared/HubThemeBridge.astro", import.meta.url), "utf8").replace(/\r\n/g, "\n").split("---\n")[1];
  const core = readFileSync(new URL("./theme-core.mjs", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const bridge = new Function("themeCore", "V1_KEY", `${front.replace(/^import.*$/gm, "")}\nreturn bridge;`)(core, V1_KEY) as string;

  /** Runs the inline script on a bare page and returns what it does to it; `blocked` storage throws. */
  function open(iso: string, { blocked = false, url = "https://hub.test/", store = {} as Record<string, string> } = {}) {
    let now = at(iso);
    const refuse = () => {
      throw new Error("storage is blocked");
    };
    const localStorage = {
      getItem: (key: string) => (blocked ? refuse() : (store[key] ?? null)),
      setItem: (key: string, value: string) => (blocked ? refuse() : void (store[key] = value)),
      removeItem: (key: string) => (blocked ? refuse() : void delete store[key]),
    };
    const documentElement = { dataset: {} as Record<string, string>, toggleAttribute: () => undefined };
    const document = { documentElement, querySelector: () => null, addEventListener: () => undefined };
    const window = {} as { __hubTheme: { set(key: string | null): void }; __hubThemeBoot(): void };
    class FakeDate extends Date {
      static override now = () => now;
    }
    new Function("window", "document", "localStorage", "location", "Date", bridge)(window, document, localStorage, { href: url }, FakeDate);
    const boot = () => {
      window.__hubThemeBoot();
      return `${documentElement.dataset.hubTheme} ${documentElement.dataset.hubSeason || "-"}`;
    };
    return { store, boot, set: (key: string | null) => window.__hubTheme.set(key), at: (next: string) => void (now = at(next)) };
  }

  it("stays within its budget of 1.65 KB gzip", () => {
    const gzip = gzipSync(bridge, { level: 9 }).length;
    assert.ok(gzip <= 1.65 * 1024, `the bridge is ${gzip} bytes gzip`);
  });

  it("marks the root in season only", () => {
    assert.equal(open("2026-12-14T23:59:59+07:00", { url: "https://hub.test/?theme=xmas", store: { [OVERRIDE_KEY]: "firefly" } }).boot(), "firefly -");
    assert.equal(open("2026-12-15T00:00:00+07:00").boot(), "xmas xmas");
    assert.equal(open("2026-12-25T00:00:00+07:00", { store: { [OVERRIDE_KEY]: "firefly" } }).boot(), "firefly xmas");
  });

  for (const blocked of [false, true]) {
    it(`brings the earlier choice back after the season${blocked ? " when storage is blocked" : ""}`, () => {
      const page = open("2026-12-25T12:00:00+07:00", { blocked });
      page.set("firefly");
      assert.equal(page.boot(), "firefly xmas");
      page.set("xmas");
      assert.equal(page.boot(), "xmas xmas");
      if (!blocked) assert.deepEqual(page.store, { [OVERRIDE_KEY]: "firefly", [SEASON_KEY]: "xmas" });
      page.at("2027-01-03T00:00:00+07:00");
      assert.equal(page.boot(), "firefly -");
    });

    it(`another theme or automatic clears the seasonal choice${blocked ? " when storage is blocked" : ""}`, () => {
      const page = open("2026-12-25T12:00:00+07:00", { blocked });
      page.set("xmas");
      page.set("skyglass");
      assert.equal(page.boot(), "skyglass xmas");
      page.set("xmas");
      page.set(null);
      assert.deepEqual(page.store, {});
      page.at("2027-01-03T00:00:00+07:00");
      assert.equal(page.boot(), `${weeklyTheme(at("2027-01-03T00:00:00+07:00"))} -`);
    });
  }
});

describe("theme-core source", () => {
  const source = readFileSync(new URL("./theme-core.mjs", import.meta.url), "utf8");

  it("survives export stripping for raw inlining", () => {
    const stripped = source.replace(/^export /gm, "");
    assert.doesNotMatch(stripped, /^\s*(import|export)\b/m);
    const fn = new Function(`${stripped}\nreturn { weeklyTheme, resolveTheme, themeByKey };`);
    const api = fn() as { weeklyTheme: (ms: number) => string };
    assert.equal(api.weeklyTheme(NOW), "mothlight");
  });

  it("holds no novel data", () => {
    assert.doesNotMatch(source, /_novels|titleEn|"sea"/);
  });

  it("stays small once comments are stripped (bridge budget, 8.4 item 24)", () => {
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\n\s*\n/g, "\n");
    const gzip = gzipSync(code).length;
    // 1100 until 2026-12-30; the seventh theme brought its row and an epoch.
    assert.ok(gzip <= 1150, `theme-core is ${gzip} bytes gzip without comments`);
  });
});

describe("hub theme copy", () => {
  it("has one row per registry key, in registry order", () => {
    assert.deepEqual(
      HUB_THEME_COPY.map((row) => row.key),
      HUB_THEMES.map((row) => row.key),
    );
  });

  it("fills every field with Thai text and starts hit labels with กด", () => {
    for (const row of HUB_THEME_COPY) {
      for (const field of ["placeTh", "blurbTh", "stageHitTh", "midHitTh"] as const) {
        assert.match(row[field], /^[฀-๿]/, `${row.key}.${field}`);
      }
      assert.ok(row.stageHitTh.startsWith("กด"), row.key);
      assert.ok(row.midHitTh.startsWith("กด"), row.key);
    }
  });
});
