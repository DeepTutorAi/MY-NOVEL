// Runs after the build: every page of a closed novel is replaced by its gate page carrying that page
// encrypted. Without a password the gate ships with nothing in it, so plain text never reaches the
// site. Used by scripts/sea/seal-pages.mjs and scripts/hizumi/seal.mjs.
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { sealText } from "./seal-core.mjs";

/** @param {string} dir */
async function htmlFiles(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".html")).map((entry) => join(entry.parentPath, entry.name));
}

/**
 * @param {string} dir The novel's folder in the build output.
 * @param {string | undefined} password
 * @param {{ sealedId: string, deriveKey: (password: string) => Promise<CryptoKey>, lostMarker: string }} options
 *   sealedId: id of the empty `<script type="application/json">` in the gate page; lostMarker: the error when it is missing.
 * @returns {Promise<{ pages: number, empty: boolean }>}
 */
export async function sealPages(dir, password, { sealedId, deriveKey, lostMarker }) {
  const marker = new RegExp(`<script[^>]*\\bid="${sealedId}"[^>]*><\\/script>`);
  const gateDir = join(dir, "gate");
  const template = await readFile(join(gateDir, "index.html"), "utf8");
  if (!marker.test(template)) throw new Error(lostMarker);

  const pages = (await htmlFiles(dir)).filter((path) => !path.startsWith(gateDir + sep));
  const key = password ? await deriveKey(password) : null;
  for (const page of pages) {
    const payload = key ? JSON.stringify(await sealText(await readFile(page, "utf8"), key)) : "";
    await writeFile(page, template.replace(marker, () => `<script type="application/json" id="${sealedId}">${payload}</script>`));
  }
  await rm(gateDir, { recursive: true, force: true });
  return { pages: pages.length, empty: !key };
}
