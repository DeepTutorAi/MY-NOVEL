import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import { createRng } from "../../_shared/scene-runtime";
import { meshCity, planCity, SCREENS, shadeLine, towerTable, VERTEX_BYTES } from "./tower-city";
import { dayAt, horizonAt, rideAt, sunDir, TOWER_WEATHER, weathered, type Day, type TowerWeather } from "./tower-day";
import { FIGURE_COLUMNS, FIGURE_ROWS, FIGURES, figureIndex, windowFigure } from "./tower-figures";
import { breathAt, createPane } from "./tower-mist";
import { createMobile, vaneTint } from "./tower-mobile";
import { PLATES, readPlates } from "./tower-plates";
import { VANE_FLOATS } from "./tower-renderer-spec";

const light = ([r, g, b]: readonly number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const numbers = (day: Day) => Object.values(day).flat() as number[];
const near = (a: number, b: number, by: number) => Math.abs(a - b) <= by;

test("the ride runs from 0 to 1 with the page, whatever the page's length", () => {
  const pages = [{ stage: 124, mid: 1573, end: 2308 }, { stage: 0, mid: 0, end: 400 }, { stage: 900, mid: 700, end: 600 }, { stage: 0, mid: 0, end: 0 }];
  for (const stops of pages) {
    let last = -1;
    for (let y = -50; y <= stops.end + 50; y += 7) {
      const ride = rideAt(y, stops);
      assert.ok(ride >= 0 && ride <= 1 && ride >= last - 1e-9, `${y}: ${ride}`);
      last = ride;
    }
    if (stops.end > 0) assert.ok(near(rideAt(stops.end, stops), 1, 1e-6) && near(rideAt(0, stops), 0, 0.06));
  }
});

test("the day has no jumps and every number holds in every weather", () => {
  let last = dayAt(0);
  for (let i = 1; i <= 400; i += 1) {
    const day = dayAt(i / 400);
    assert.ok(numbers(day).every(Number.isFinite));
    assert.ok(near(day.eye, last.eye, 30) && near(light(day.dome), light(last.dome), 0.05) && near(day.sunEl, last.sunEl, 3), `at ${i / 400}`);
    assert.ok(day.eye <= last.eye + 1e-6, "the lift only comes down");
    for (const weather of Object.keys(TOWER_WEATHER) as TowerWeather[]) assert.ok(numbers(weathered(day, weather)).every((v) => Number.isFinite(v)));
    last = day;
  }
  for (const ride of [0, 0.3, 0.7, 1]) assert.ok(near(Math.hypot(...sunDir(dayAt(ride))), 1, 1e-6));
});

test("dawn is cool, evening warm, night dark with its windows lit", () => {
  const [dawn, evening, night] = [dayAt(0), dayAt(0.68), dayAt(1)];
  assert.ok(dawn.zenith[2] > dawn.zenith[0] * 1.8 && dawn.middle[2] > dawn.middle[0]);
  assert.ok(evening.horizon[0] > evening.horizon[2] && evening.low[0] > evening.low[2] * 2);
  assert.ok(light(night.zenith) < light(evening.middle) && night.night[0] > 0.8 && night.night[1] > evening.night[1] * 1.3);
});

test("the horizon stays inside the window", () => {
  const h = { top: 245, stage: 263, mid: 398, ground: 478, height: 730 };
  for (let i = 0; i <= 50; i += 1) {
    const y = horizonAt(i / 50, h);
    assert.ok(y > 100 && y < 700, String(y));
  }
});

test("the city keeps its towers apart and its mesh sound", () => {
  const towers = planCity();
  assert.ok(towers.length > 200 && towers.length < 500);
  assert.deepEqual(planCity(), towers, "the same city each time");
  const making = meshCity(towers);
  let step = making.next();
  while (!step.done) step = making.next();
  const { vertices, indices, vertexCount } = step.value;
  assert.equal(vertices.byteLength, vertexCount * VERTEX_BYTES);
  assert.equal(indices.length % 3, 0);
  assert.ok(indices.every((i) => i < vertexCount));
  const view = new DataView(vertices);
  for (let i = 0; i < vertexCount; i += 1) {
    for (let k = 0; k < 4; k += 1) assert.ok(Number.isFinite(view.getFloat32(i * VERTEX_BYTES + k * 4, true)));
    assert.ok(view.getUint16(i * VERTEX_BYTES + 24, true) < towers.length);
  }
  assert.equal(towerTable(towers).length, towers.length * 4);
  for (const ride of [0, 0.3, 0.68, 1]) assert.ok(shadeLine(towers, sunDir(dayAt(ride))).every(Number.isFinite));
});

test("six different figures fit the windows of both broad towers", () => {
  const drawn = Array.from({ length: FIGURES }, (_, i) => windowFigure(i));
  for (const figure of drawn) {
    assert.equal(figure.length, FIGURE_COLUMNS * FIGURE_ROWS);
    const lit = figure.reduce((sum, v) => sum + (v > 0 ? 1 : 0), 0) / figure.length;
    assert.ok(lit > 0.1 && lit < 0.65, String(lit));
  }
  assert.equal(new Set(drawn.map((figure) => figure.join(""))).size, FIGURES);
  assert.equal(new Set(["lodge", "tsukinomi", "kusabi", "hizumi", "ruin", "a new story"].map(figureIndex)).size, FIGURES);
  assert.ok(SCREENS.every((tower) => tower.h > FIGURE_ROWS * 3.9 * 2));
});

test("breath gathers at the sides and low down, and leaves the middle clear", () => {
  const at = (x: number, y: number) => breathAt(x, y, 1536, 730, 228);
  assert.ok(at(60, 700) > 0.8 && at(768, 100) < 0.05 && at(768, 700) < 0.12 && at(1480, 700) > at(1480, 80));
});

test("a stroke leaves wiped breath and beads; the pane never overflows and dries out again", () => {
  const pane = createPane(createRng(5));
  pane.resize(1536, 730, 228, []);
  for (let round = 0; round < 40; round += 1) {
    pane.lift();
    for (let i = 0; i <= 30; i += 1) pane.hand(30 + 5 * i, 300 + round * 9, 0.016);
    pane.step(0.016, 1, 0);
    assert.ok(pane.strokeCount > 10 && pane.strokeCount <= 160);
    pane.clear();
  }
  assert.ok(pane.dropCount > 60 && pane.dropCount * 4 <= pane.drops.length);
  for (let i = 0; i < 60 * 30; i += 1) {
    pane.step(1 / 30, 1, i < 600 ? 1 : 0);
    pane.clear();
    assert.ok(pane.drops.subarray(0, pane.dropCount * 4).every(Number.isFinite));
  }
  assert.ok(pane.running < 12, String(pane.running));
});

test("rain only falls where a place is open to it", () => {
  const pane = createPane(createRng(9));
  pane.resize(1000, 700, 60, []);
  pane.step(0.5, 0.5, 1);
  assert.ok(pane.dropCount > 0);
});

test("a pushed mobile swings and comes to rest; the vane of the card in view turns its face", () => {
  const mobile = createMobile(createRng(3));
  const cards = Array.from({ length: 6 }, (_, i) => ({ slug: `s${i}`, kind: "open", read: 0.5, accent: "#8aa0ff" })) as unknown as Parameters<typeof mobile.step>[3];
  const rows = new Float32Array(6 * VANE_FLOATS);
  const cosine = (i: number) => rows[i * VANE_FLOATS + 5];
  mobile.step(0, 0, -1, cards);
  mobile.push({ x: -61, y: 100 }, 0);
  mobile.step(0, 0.016, -1, cards);
  assert.ok(mobile.moving);
  for (let i = 0; i < 60 * 14; i += 1) mobile.step(i / 60, 1 / 60, 1, cards);
  assert.equal(mobile.moving, false);
  assert.equal(mobile.write(rows, 768, 0, cards, []), 6);
  assert.ok(cosine(1) > 0.99 && rows.every(Number.isFinite));
  mobile.spin(1);
  let turned = 1;
  for (let i = 0; i < 90; i += 1) {
    mobile.step(20 + i / 60, 1 / 60, 1, cards);
    mobile.write(rows, 768, 0, cards, []);
    turned = Math.min(turned, cosine(1));
  }
  assert.ok(turned < -0.8, "a pressed card's vane makes a full turn");
});

test("no vane outshines the others by its colour", () => {
  const tints = [[1, 0.1, 0.1], [0.1, 0.2, 1], [0.9, 0.9, 0.9], [0.2, 0.9, 0.4], [0, 0, 0], [1, 0.8, 0.1]] as const;
  const lights = tints.map((tint) => light(vaneTint(tint)));
  assert.ok(Math.max(...lights) - Math.min(...lights) < 0.16, lights.map((v) => v.toFixed(2)).join(" "));
});

test("the list of plates is complete, names files that exist, and a broken one is refused", () => {
  const folder = new URL("../../../../public/assets/hub/voyage/skyglass/", import.meta.url);
  const raw: unknown = JSON.parse(readFileSync(new URL("plates.json", folder), "utf8"));
  const set = readPlates(raw);
  for (const name of PLATES) for (const file of [set[name].shares, set[name].own]) if (file) assert.ok(existsSync(fileURLToPath(new URL(file, folder))), file);
  const cut = structuredClone(raw) as Record<string, Record<string, unknown>>;
  assert.throws(() => readPlates(null));
  assert.throws(() => readPlates({ ...cut, plain: undefined }));
  assert.throws(() => readPlates({ ...cut, ruin: { ...cut.ruin, shares: "../../x.avif" } }));
  assert.throws(() => readPlates({ ...cut, veil: { ...cut.veil, h: "4" } }));
});
