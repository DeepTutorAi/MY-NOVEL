// The lock a closed novel ships behind. The same WebCrypto code encrypts at build time and opens in
// the browser. No password or check value is stored: a wrong password is simply a failed decrypt.
// This protects the deployed site only, since the chapters are in a public repo. Each novel keeps
// its own salt (scripts/sea/seal-core.mjs, scripts/hizumi/seal.mjs).

const encoder = new TextEncoder();

export const SEAL_ITERATIONS = 600_000;

/** @param {Uint8Array} bytes */
function toBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** @param {string} text */
function fromBase64(text) {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}

/**
 * Capitals and spacing do not decide whether the password is right.
 * @param {string} text
 */
export function normalizeSealPassword(text) {
  return text.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * @param {string} password
 * @param {string} salt
 * @param {number} [iterations]
 */
export async function deriveSealKey(password, salt, iterations = SEAL_ITERATIONS) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(normalizeSealPassword(password)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations },
    material,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
}

/** @param {CryptoKey} key */
export async function exportSealKey(key) {
  return toBase64(new Uint8Array(await crypto.subtle.exportKey("raw", key)));
}

/** @param {string} stored */
export function importSealKey(stored) {
  return crypto.subtle.importKey("raw", fromBase64(stored), { name: "AES-GCM" }, true, ["decrypt"]);
}

/**
 * @param {string} text
 * @param {CryptoKey} key
 * @returns {Promise<{ iv: string, data: string }>}
 */
export async function sealText(text, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(text));
  return { iv: toBase64(iv), data: toBase64(new Uint8Array(data)) };
}

/**
 * Rejects when the key is wrong or the text was changed.
 * @param {{ iv: string, data: string }} sealed
 * @param {CryptoKey} key
 */
export async function openSealed(sealed, key) {
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(sealed.iv) }, key, fromBase64(sealed.data));
  return new TextDecoder().decode(plain);
}
