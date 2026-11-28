// Post-build guard for the Hizumi output while the novel is behind its gate.
//
// Checks, against the synced content (src/content/hizumi) and the page data:
//   - every chapter (00-12) and extra (01-03) page was built, so an empty content store fails;
//   - while closed (seal-core.mjs): every page under dist/hizumi is sealed and the gate template
//     itself was removed;
//   - no html/js/css/json/xml/txt/svg file anywhere in dist carries a chapter's first paragraph or
//     title, a newspaper headline, or a character's name in readable form (the sealed payloads are
//     encrypted, so this covers bundles, other novels' pages and the hub);
//   - only the web images reach dist/assets/hizumi;
//   - with HIZUMI_SITE_PASSWORD set, each page is opened to prove its own text is inside, which
//     also shows the searches above had something real to find.
//
// Run after `pnpm build` with HIZUMI_SITE_PASSWORD set:
//   pnpm hizumi:verify-dist [dist folder, default dist]
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { HIZUMI_CHARACTERS } from "../../data/hizumi/characters";
import { PRESS_EDITIONS } from "../../data/hizumi/newspaper";
import { firstParagraphProbe, frontmatterTitle, stripFrontmatter } from "../sea/verify-sea-dist";
import { openSealed } from "../_shared/seal-core.mjs";
import { HIZUMI_CLOSED, HZM_SEALED_ID, deriveHizumiKey } from "./seal-core.mjs";

const SCANNED_EXTENSIONS = new Set([".html", ".js", ".mjs", ".css", ".json", ".xml", ".txt", ".webmanifest", ".md", ".svg"]);
const CONTENT_DIR = "src/content/hizumi";
const CHAPTER_IDS = Array.from({ length: 13 }, (_, n) => String(n).padStart(2, "0"));
const EXTRA_IDS = ["01", "02", "03"];
// Shorter titles are ordinary words and would match anywhere (Thai marks count as characters).
const MIN_TITLE_NEEDLE = 8;
const MIN_NAME_NEEDLE = 6;
// The web images and the hub card covers; anything else is working material.
const ALLOWED_ASSETS = /^assets\/hizumi\/images\/(?:web\/[^/]+|hub-card[^/]*\.webp)$/;
// Other novels' pages may use the same ordinary words, and the crossover cast's own names.
const OTHER_NOVEL_FILE = /^(?:lodge|kusabi|tsukinomi|sea|assets\/(?:lodge|kusabi|tsukinomi|sea))\//;
const SEALED_PAYLOAD = new RegExp(`id="${HZM_SEALED_ID}">([^<]*)<`);

interface Entry {
  kind: "chapter" | "extra";
  id: string;
  /** Built page, relative to dist. */
  page: string;
  source: string;
}

interface Needle {
  label: string;
  value: string;
  /** Skip other novels' pages and assets when searching for this needle. */
  outsideOtherNovels?: boolean;
}

const entries = (): Entry[] => [
  ...CHAPTER_IDS.map((id) => ({ kind: "chapter" as const, id, page: `hizumi/chapters/${id}/index.html`, source: `${CONTENT_DIR}/chapters/${id}.md` })),
  ...EXTRA_IDS.map((id) => ({ kind: "extra" as const, id, page: `hizumi/extra/${id}/index.html`, source: `${CONTENT_DIR}/extras/${id}.md` })),
];

/** The first paragraph probe, with the ::scene directives (rendered as headers, not prose) left out. */
export function proseProbe(markdown: string): string | null {
  return firstParagraphProbe(stripFrontmatter(markdown).replace(/^::[a-z][^\n]*$/gm, ""));
}

function decodeScriptEscapes(text: string): string {
  return text.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))).replace(/\\\//g, "/");
}

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

export function verifyHizumiDist(root: string, { distDir = "dist", closed = HIZUMI_CLOSED } = {}): { errors: string[]; notes: string[] } {
  const errors: string[] = [];
  const notes: string[] = [];
  const dist = join(root, distDir);
  if (!existsSync(dist)) return { errors: [`${distDir}/ is missing. Run pnpm build first.`], notes };

  const list = entries();
  for (const entry of list) {
    if (!existsSync(join(dist, entry.page))) errors.push(`dist/${entry.page} is missing (empty content store? run pnpm hizumi:sync and rebuild)`);
    if (!existsSync(join(root, entry.source))) errors.push(`${entry.source} is missing. Run pnpm hizumi:sync.`);
  }

  const needles: Needle[] = [];
  for (const entry of list.filter((candidate) => existsSync(join(root, candidate.source)))) {
    const markdown = readFileSync(join(root, entry.source), "utf8");
    const probe = proseProbe(markdown);
    if (probe) needles.push({ label: `first paragraph of ${entry.kind} ${entry.id}`, value: probe });
    else errors.push(`${entry.source}: no paragraph long enough to probe`);
    const title = frontmatterTitle(markdown);
    if (title && [...title].length >= MIN_TITLE_NEEDLE) {
      needles.push({ label: `title of ${entry.kind} ${entry.id}`, value: title, outsideOtherNovels: true });
    }
  }
  for (const edition of Object.values(PRESS_EDITIONS)) {
    needles.push({ label: `${edition.id} edition headline`, value: edition.lead.headline });
  }
  for (const person of HIZUMI_CHARACTERS) {
    if ([...person.nameTh].length >= MIN_NAME_NEEDLE) {
      needles.push({ label: `name of ${person.id}`, value: person.nameTh, outsideOtherNovels: true });
    }
  }

  const allPaths = walk(dist);
  const stray = allPaths
    .map((path) => relative(dist, path).replaceAll("\\", "/"))
    .filter((path) => path.startsWith("assets/hizumi/") && !ALLOWED_ASSETS.test(path));
  if (stray.length) errors.push(`unexpected files under dist/assets/hizumi (${stray.length}): ${stray.slice(0, 5).join(", ")}`);

  const files = allPaths
    .filter((path) => SCANNED_EXTENSIONS.has(extname(path).toLowerCase()))
    .map((path) => {
      const raw = readFileSync(path, "utf8");
      return { path: relative(dist, path).replaceAll("\\", "/"), text: /\.(m?js|json)$/.test(path) ? decodeScriptEscapes(raw) : raw };
    });

  if (closed) {
    const hits = new Map<string, string[]>();
    for (const file of files) {
      const otherNovel = OTHER_NOVEL_FILE.test(file.path);
      for (const needle of needles) {
        if ((needle.outsideOtherNovels && otherNovel) || !file.text.includes(needle.value)) continue;
        const key = `${needle.label}: "${needle.value}"`;
        hits.set(key, [...(hits.get(key) ?? []), `dist/${file.path}`]);
      }
    }
    for (const [needle, paths] of hits) {
      errors.push(`${needle} is readable in ${paths.slice(0, 5).join(", ")}${paths.length > 5 ? ` (+${paths.length - 5} more)` : ""}`);
    }
    // Built without the password, a page is the gate with nothing to open: still sealed.
    for (const file of files.filter((candidate) => /^hizumi\/.*\.html$/.test(candidate.path))) {
      if (!file.text.includes(`id="${HZM_SEALED_ID}"`)) errors.push(`dist/${file.path} is not sealed`);
    }
    if (existsSync(join(dist, "hizumi", "gate"))) errors.push("dist/hizumi/gate should have been removed after sealing");
  }

  notes.push(`pages checked: ${list.length + 4}`, `needles: ${needles.length}`, `files scanned: ${files.length}`);
  return { errors, notes };
}

/** Opens each sealed page with the password and checks its own text is what comes out. */
export async function verifySealedPages(root: string, distDir: string, password: string): Promise<string[]> {
  const errors: string[] = [];
  const key = await deriveHizumiKey(password);
  const open = async (path: string): Promise<string | null> => {
    const file = join(root, distDir, path);
    if (!existsSync(file)) return null;
    const payload = SEALED_PAYLOAD.exec(readFileSync(file, "utf8"))?.[1];
    if (!payload?.trim()) {
      errors.push(`dist/${path} carries nothing to open`);
      return null;
    }
    try {
      return await openSealed(JSON.parse(payload) as { iv: string; data: string }, key);
    } catch {
      errors.push(`dist/${path} does not open with HIZUMI_SITE_PASSWORD`);
      return null;
    }
  };
  for (const entry of entries()) {
    const page = await open(entry.page);
    const probe = proseProbe(readFileSync(join(root, entry.source), "utf8"));
    if (page !== null && probe && !page.includes(probe)) errors.push(`sealed ${entry.kind} ${entry.id} opens but lacks "${probe}"`);
  }
  const home = await open("hizumi/index.html");
  if (home !== null && !home.includes(PRESS_EDITIONS.launch.lead.headline)) errors.push("sealed home page lacks the launch edition headline");
  for (const path of ["hizumi/chapters/index.html", "hizumi/characters/index.html", "hizumi/extra/index.html"]) {
    if ((await open(path)) === null && existsSync(join(root, distDir, path))) errors.push(`dist/${path} did not open`);
  }
  return errors;
}

const isMain = process.argv[1] ? fileURLToPath(import.meta.url) === process.argv[1] : false;

if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
  const distDir = process.argv[2] ?? "dist";
  const { errors, notes } = verifyHizumiDist(root, { distDir });
  if (HIZUMI_CLOSED) {
    const password = process.env.HIZUMI_SITE_PASSWORD;
    if (password) {
      errors.push(...(await verifySealedPages(root, distDir, password)));
      notes.push("sealed pages opened with HIZUMI_SITE_PASSWORD");
    } else {
      notes.push("HIZUMI_SITE_PASSWORD is not set: sealed pages were not opened");
    }
  }
  for (const note of notes) console.log(note);
  if (errors.length) {
    console.error(`hizumi:verify-dist FAILED (${errors.length}):`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exitCode = 1;
  } else {
    console.log("hizumi:verify-dist: OK");
  }
}
