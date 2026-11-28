import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { NOVELS, UPCOMING_NOVELS, type NovelMeta } from "../../../data/_novels";
import { cardImageHash, type CardImageManifest } from "./card-images-core";

const root = process.cwd();
const manifest = JSON.parse(readFileSync(join(root, "src/data/hub/card-images.json"), "utf8")) as CardImageManifest;
const cards = [...(NOVELS as readonly NovelMeta[]).filter((novel) => novel.heroState !== "placeholder"), ...UPCOMING_NOVELS];

describe("hub card image sizes", () => {
  it("are current for every card's art (pnpm hub:card-images)", () => {
    for (const card of cards) {
      const entry = manifest[card.slug];
      assert.ok(entry, `${card.slug} has no sizes`);
      assert.equal(entry.source, card.heroImage, `${card.slug} sizes come from other art`);
      const hash = cardImageHash(readFileSync(join(root, "public", card.heroImage)));
      assert.equal(entry.hash, hash, `${card.slug} art changed after its sizes were made`);
      for (const size of entry.sizes) assert.ok(existsSync(join(root, "public", size.url)), `${size.url} is missing`);
    }
  });

  it("cover a desktop card at 1x and 2x and a phone card at 3x", () => {
    for (const card of cards) {
      const widths = manifest[card.slug].sizes.map((size) => size.width);
      assert.deepEqual(widths, [...widths].sort((a, b) => a - b), `${card.slug} sizes out of order`);
      assert.ok(widths.some((width) => width >= 524 && width <= 800), `${card.slug} has no size near one desktop card`);
      assert.ok(widths[widths.length - 1] >= Math.min(1048, manifest[card.slug].width), `${card.slug} tops out too small`);
    }
  });
});
