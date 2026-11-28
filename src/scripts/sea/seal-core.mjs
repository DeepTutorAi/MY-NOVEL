// Locks the Sea pages while the novel is closed. The WebCrypto code is shared with every closed
// novel (scripts/_shared/seal-core.mjs); Sea keeps its own salt and keys here. No password or check
// value is stored: a wrong password is simply a failed decrypt. This protects the deployed site only,
// since the chapters are in a public repo.
import { deriveSealKey, exportSealKey, importSealKey, normalizeSealPassword, openSealed, sealText } from "../_shared/seal-core.mjs";

/** The one switch. Set to false to open the novel: pages ship plain and the hub shows its usual card. */
export const SEA_CLOSED = false;

export const SEA_KEY_STORAGE = "sea:site-key";
export const SEA_ATTEMPTS_KEY = "sea:gate-attempts";

const SALT = "piichan-novels:sea-gate:v1";
const ITERATIONS = 600_000;

/**
 * Capitals and spacing do not decide whether the password is right.
 * @param {string} text
 */
export function normalizeSeaPassword(text) {
  return normalizeSealPassword(text);
}

/** @param {string} password */
export async function deriveSeaKey(password) {
  return deriveSealKey(password, SALT, ITERATIONS);
}

/** @param {CryptoKey} key */
export async function exportSeaKey(key) {
  return exportSealKey(key);
}

/** @param {string} stored */
export function importSeaKey(stored) {
  return importSealKey(stored);
}

export { openSealed, sealText };
