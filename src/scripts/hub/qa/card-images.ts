// Hub card image sizes. For every card's art, writes smaller WebP copies to
// public/assets/_shared/images/hub-cards/<slug>-<width>.webp and records them in
// src/data/hub/card-images.json, which the card components read to build srcset.
// Run after changing a card's art; `--check` only verifies the manifest is current.
//   pnpm hub:card-images [--check]
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { NOVELS, UPCOMING_NOVELS, type NovelMeta } from "../../../data/_novels";
import { cardImageHash, type CardImageManifest } from "./card-images-core";

/** Rendered card media is about 524 CSS px on desktop and 358-748 px on phones (src/styles/_shared/hub.css). */
const WIDTHS = [480, 720, 1080] as const;
const QUALITY = 74;
const OUT_DIR = "public/assets/_shared/images/hub-cards";
const MANIFEST = "src/data/hub/card-images.json";

const root = process.cwd();
const check = process.argv.includes("--check");

const cards = [
  ...(NOVELS as readonly NovelMeta[]).filter((novel) => novel.heroState !== "placeholder").map((novel) => ({ slug: novel.slug, source: novel.heroImage })),
  ...UPCOMING_NOVELS.map((novel) => ({ slug: novel.slug, source: novel.heroImage })),
];

const manifest: CardImageManifest = {};
const stale: string[] = [];
const current: CardImageManifest = existsSync(join(root, MANIFEST)) ? JSON.parse(readFileSync(join(root, MANIFEST), "utf8")) : {};

if (!check) mkdirSync(join(root, OUT_DIR), { recursive: true });

for (const card of cards) {
  const file = join(root, "public", card.source);
  const bytes = readFileSync(file);
  const hash = cardImageHash(bytes);
  if (check) {
    const entry = current[card.slug];
    if (!entry || entry.source !== card.source || entry.hash !== hash) stale.push(card.slug);
    else for (const size of entry.sizes) if (!existsSync(join(root, "public", size.url))) stale.push(`${card.slug} (${size.url})`);
    continue;
  }
  const meta = await sharp(bytes).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const sizes: { url: string; width: number }[] = [];
  for (const target of WIDTHS) {
    if (target >= width) continue;
    const url = `/assets/_shared/images/hub-cards/${card.slug}-${target}.webp`;
    await sharp(bytes).resize({ width: target }).webp({ quality: QUALITY, effort: 6 }).toFile(join(root, "public", url));
    sizes.push({ url, width: target });
  }
  // Art no wider than the largest size serves itself as the top candidate.
  if (width <= WIDTHS[WIDTHS.length - 1]) sizes.push({ url: card.source, width });
  manifest[card.slug] = { source: card.source, hash, width, height, sizes };
  console.log(`${card.slug}: ${width}x${height} -> ${sizes.map((size) => size.width).join(", ")}`);
}

if (check) {
  if (stale.length) {
    console.error(`hub card images are stale: ${stale.join(", ")}. Run pnpm hub:card-images.`);
    process.exit(1);
  }
  console.log(`hub card images current (${cards.length} cards)`);
} else {
  writeFileSync(join(root, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`wrote ${MANIFEST}`);
}
