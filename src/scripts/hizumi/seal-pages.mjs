// Runs after the build (astro.config.mjs): every Hizumi page is replaced by the gate carrying that
// page encrypted. The build reads the password from HIZUMI_SITE_PASSWORD; without it the gate ships
// with nothing to open. Node only.
import { sealPages } from "../_shared/seal-pages.mjs";
import { HZM_SEALED_ID, deriveHizumiKey } from "./seal-core.mjs";

/**
 * @param {string} dir dist/hizumi
 * @param {string | undefined} password
 */
export function sealHizumiPages(dir, password) {
  return sealPages(dir, password, {
    sealedId: HZM_SEALED_ID,
    deriveKey: deriveHizumiKey,
    lostMarker: "The Hizumi gate page has lost its sealed marker, so the pages cannot be locked.",
  });
}
