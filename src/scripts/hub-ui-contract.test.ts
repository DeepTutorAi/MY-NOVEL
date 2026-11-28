import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { NOVELS, UPCOMING_NOVELS } from "../data/_novels";
import { SEA_CLOSED } from "./sea/seal-core.mjs";

const root = process.cwd();

function projectPath(path: string): string {
  return join(root, path);
}

function readProjectFile(path: string): string {
  return readFileSync(projectPath(path), "utf8");
}

describe("Fiction hub visual contract", () => {
  it("uses a safe Sea hub image and labels the story as dark fantasy adventure", () => {
    const novels = readProjectFile("src/data/_novels.ts");
    const manifest = readProjectFile("assets-manifest.md");
    const imagePath = "public/assets/sea/images/hub-sea-dark-adventure.webp";

    assert.equal(existsSync(projectPath(imagePath)), true, `${imagePath} should exist`);
    assert.ok(statSync(projectPath(imagePath)).size > 50_000, `${imagePath} should be a real generated image`);
    assert.match(novels, /hub-sea-dark-adventure\.(png|webp)/);
    assert.match(novels, /ดาร์กแฟนตาซี · ผจญภัย/);
    assert.doesNotMatch(novels, /hero-sea\.(png|webp)/);
    assert.match(manifest, /hub-sea-dark-adventure\.(png|webp)/);
    assert.match(manifest, /no author name or in-image text/);
  });

  it("matches the Sea lock flag on the hub and keeps the locked card free of English titles", () => {
    const novelCard = readProjectFile("src/components/_shared/NovelCard.astro");

    assert.deepEqual(
      NOVELS.filter((novel) => novel.status !== "เผยแพร่").map((novel) => novel.slug),
      SEA_CLOSED ? ["sea"] : [],
    );
    assert.match(novelCard, /useImage \? \(/);
    assert.doesNotMatch(novelCard, /<script/);
    const locked = novelCard.slice(novelCard.indexOf('class="novel-card is-disabled"'));
    assert.doesNotMatch(locked, /titleEn/);
    assert.match(locked, /ยังไม่เปิดให้อ่าน/);
  });

  it("announces Hizumi (left) then Ruin (right) as upcoming cards; only Hizumi opens, and only its gate", () => {
    const upcomingCard = readProjectFile("src/components/_shared/UpcomingNovelCard.astro");
    const hub = readProjectFile("src/pages/index.astro");

    assert.deepEqual(
      UPCOMING_NOVELS.map((novel) => novel.slug),
      ["hizumi", "ruin"],
    );
    // Author decision 2026-11-24: Hizumi stays a "coming soon" card but opens its password gate.
    assert.deepEqual(
      UPCOMING_NOVELS.map((novel) => ("opens" in novel ? novel.opens : null)),
      ["/hizumi/", null],
    );
    assert.match(upcomingCard, /novel\.opens \? "a" : "article"/);
    assert.doesNotMatch(upcomingCard, /data-novel-slug/);
    assert.match(upcomingCard, /data-upcoming-slug/);
    assert.match(upcomingCard, /เร็วๆ นี้/);
    for (const novel of UPCOMING_NOVELS) {
      const imagePath = `public${novel.heroImage}`;
      assert.equal(existsSync(projectPath(imagePath)), true, `${imagePath} should exist`);
    }
    assert.ok(
      hub.indexOf("UPCOMING_NOVELS.map") > hub.indexOf("NOVELS.map((novel) => <NovelCard"),
      "upcoming cards follow the published ones",
    );
  });

  it("adds restrained shooting stars to the hub background without overwhelming the constellation field", () => {
    const core = readProjectFile("src/scripts/hub/lightfall-core.ts");
    const scene = readProjectFile("src/scripts/hub/lightfall-scene.ts");

    assert.match(scene, /interface ShootingStar/);
    assert.match(scene, /nextShootingStarAt/);
    assert.match(scene, /drawShootingStar/);
    assert.match(scene, /reducedMotionFrame/);
    assert.match(core, /SHOOTING_STAR_MIN_S = 5/);
    assert.match(core, /SHOOTING_STAR_MAX_S = 9/);
  });
});
