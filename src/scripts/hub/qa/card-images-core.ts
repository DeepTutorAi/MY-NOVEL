// Pure helpers for the hub card image sizes (card-images.ts writes them; the card components read them).
import { createHash } from "node:crypto";

export interface CardImageSize {
  /** Site path under public/, without the base path. */
  url: string;
  width: number;
}

export interface CardImageEntry {
  /** The card's art as listed in src/data/_novels.ts. */
  source: string;
  /** First 16 hex digits of the art's sha256, so changed art without new sizes is caught. */
  hash: string;
  width: number;
  height: number;
  /** Ascending by width. */
  sizes: CardImageSize[];
}

export type CardImageManifest = Record<string, CardImageEntry>;

export function cardImageHash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex").slice(0, 16);
}
