// Locks the Hizumi pages while the novel is announced as coming soon. The hub card stays in the
// upcoming row but opens /hizumi/, where the gate asks for the password (the English title, author
// decision 2026-11-24). Same WebCrypto lock as Sea (scripts/_shared/seal-core.mjs), with its own salt.
// Browser-safe: the build step that seals the pages is scripts/hizumi/seal-pages.mjs. Storage keys use
// "hzm:" so shared code on other novels' pages never spells the title.
import { deriveSealKey } from "../_shared/seal-core.mjs";

/** The one switch. Set to false to open the novel: pages ship plain. */
export const HIZUMI_CLOSED = true;

export const HZM_KEY_STORAGE = "hzm:site-key";
export const HZM_ATTEMPTS_KEY = "hzm:gate-attempts";
export const HZM_SEALED_ID = "hzm-sealed";

const SALT = "piichan-novels:hzm-gate:v1";

/** @param {string} password */
export function deriveHizumiKey(password) {
  return deriveSealKey(password, SALT);
}
