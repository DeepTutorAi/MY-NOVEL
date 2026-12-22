import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { mipCount, textureBytes } from "./gl-core";
import { readManifest } from "./plates";

const folder = new URL("../../../../public/assets/hub/voyage/firefly/", import.meta.url);
const manifest = () => JSON.parse(readFileSync(fileURLToPath(new URL("plates.json", folder)), "utf8"));

describe("voyage plates", () => {
  it("accepts the published manifest, and every file it names exists", () => {
    const set = readManifest(manifest());
    for (const plate of Object.values(set)) {
      if (typeof plate === "object") assert.ok(existsSync(fileURLToPath(new URL(plate.file, folder))), plate.file);
    }
  });

  it("names what is wrong with a broken manifest", () => {
    assert.throws(() => readManifest({ ...manifest(), encoding: "srgb" }), /encoding/);
    assert.throws(() => readManifest({ ...manifest(), "lamphu-b": undefined }), /lamphu-b/);
    assert.throws(() => readManifest({ ...manifest(), "nipa-a": { ...manifest()["nipa-a"], points: [[0, 1]] } }), /nipa-a/);
    assert.throws(() => readManifest({ ...manifest(), bow: { ...manifest().bow, points: [] } }), /flame/);
    assert.throws(() => readManifest(null), /encoding/);
  });

  it("counts texture memory with layers and mipmaps", () => {
    assert.equal(mipCount(1280, 720), 11);
    assert.equal(textureBytes({ width: 4, height: 4, format: "rgba8" }), 64);
    assert.equal(textureBytes({ width: 512, height: 512, layers: 3, format: "rgba8", mips: true }), 512 * 512 * 4 * 4);
  });
});
