import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FALL_SHARE, candleLeft, fallAt, librarianWalking, librarianX, lightningFlash } from "./library-life";

describe("library life", () => {
  it("burns the candelabra down through the night, never to nothing", () => {
    assert.equal(candleLeft(0), 1);
    assert.ok(candleLeft(0.5) < candleLeft(0.2));
    assert.ok(candleLeft(1) > 0.2 && candleLeft(1) < 0.35);
    assert.equal(candleLeft(-1), 1, "clamped before dusk");
  });

  it("flashes twice beyond the glass, then fades to nothing", () => {
    assert.equal(lightningFlash(-0.1), 0);
    assert.equal(lightningFlash(1.1), 0);
    assert.ok(lightningFlash(0.08) > 0.95, "the first flicker");
    assert.ok(lightningFlash(0.12) < lightningFlash(0.08) && lightningFlash(0.12) < lightningFlash(0.17), "a dip between the two");
    assert.ok(lightningFlash(0.6) < 0.02, "gone well before the end");
  });

  it("starts the falling star at the vault and lands it on the book", () => {
    const f = { fromX: 100, fromY: 50, toX: 700, toY: 900, bend: 0.2 };
    const at = { x: 0, y: 0 };
    assert.deepEqual(fallAt(f, 0, at), { x: 100, y: 50 });
    fallAt(f, 1, at);
    assert.ok(Math.abs(at.x - 700) < 1e-9 && Math.abs(at.y - 900) < 1e-9);
    assert.ok(fallAt(f, 0.3, { x: 0, y: 0 }).y < fallAt(f, 0.6, { x: 0, y: 0 }).y, "it keeps falling");
    assert.ok(FALL_SHARE > 0.5 && FALL_SHARE < 1, "the glow on the book follows the fall");
  });

  it("walks the librarian across behind the shelf with a pause in the middle", () => {
    assert.equal(librarianX(0, 0, 400), 0);
    assert.equal(librarianX(1, 0, 400), 400);
    assert.equal(librarianX(0.45, 0, 400), 200);
    assert.equal(librarianX(0.55, 0, 400), 200);
    assert.ok(!librarianWalking(0.5) && librarianWalking(0.2) && librarianWalking(0.8));
  });
});
