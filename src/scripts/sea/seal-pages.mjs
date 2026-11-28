// Runs after the build: every Sea page is replaced by the gate page carrying that page encrypted.
// Without a password the gate ships with nothing in it, so plain text can never reach the site.
// The work is shared with every closed novel (scripts/_shared/seal-pages.mjs).
import { sealPages } from "../_shared/seal-pages.mjs";
import { deriveSeaKey } from "./seal-core.mjs";

/**
 * @param {string} seaDir
 * @param {string | undefined} password
 * @returns {Promise<{ pages: number, empty: boolean }>}
 */
export async function sealSeaPages(seaDir, password) {
  return sealPages(seaDir, password, {
    sealedId: "sea-sealed",
    deriveKey: deriveSeaKey,
    lostMarker: "The Sea gate page has lost its sealed marker, so the pages cannot be locked.",
  });
}
