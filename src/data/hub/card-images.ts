// The hub card art at several widths (written by `pnpm hub:card-images`), as img src, srcset and sizes.
import type { CardImageManifest } from "../../scripts/hub/qa/card-images-core";
import { withBase } from "../../utils/base-path";
import manifestJson from "./card-images.json";

const manifest = manifestJson as CardImageManifest;

/**
 * Rendered width of a card's media (src/styles/_shared/hub.css): one column of the 1080 px shell in a
 * short landscape screen or under 781 px, half of it minus the column gap otherwise.
 */
export const CARD_IMAGE_SIZES =
  "(orientation: landscape) and (max-height: 500px) calc(100vw - 32px), (max-width: 780px) calc(100vw - 32px), (max-width: 1319.98px) calc(50vw - 34px), 524px";

export interface CardImage {
  src: string;
  srcset?: string;
}

/** The art for a card; without generated sizes (a new card before the script ran) it falls back to the source. */
export function cardImage(slug: string, source: string): CardImage {
  const entry = manifest[slug];
  if (!entry || entry.source !== source || entry.sizes.length === 0) return { src: withBase(source) };
  const fallback = entry.sizes.find((size) => size.width >= 720) ?? entry.sizes[entry.sizes.length - 1];
  return {
    src: withBase(fallback.url),
    srcset: entry.sizes.map((size) => `${withBase(size.url)} ${size.width}w`).join(", "),
  };
}
