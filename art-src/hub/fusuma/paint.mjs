// node paint.mjs [wall names or prefixes...]: paints the walls into tex/ (colour and height), and with them always the loose pieces
// of the air as tex/atlas.png. `node paint.mjs none` paints only those.
import { createRequire } from "node:module"; import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)); const require = createRequire(path.join(here, "../../../package.json")); const puppeteer = require("puppeteer").default ?? require("puppeteer");
mkdirSync(path.join(here, "tex"), { recursive: true });
const b = await puppeteer.launch({ channel: "chrome", headless: true, userDataDir: mkdtempSync(path.join(tmpdir(), "nv-")), protocolTimeout: 120000 });
const p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", String(e).slice(0, 400))); await p.setContent("<body></body>"); await p.addScriptTag({ content: readFileSync(path.join(here, "paint.js"), "utf8") });
const all = await p.evaluate(() => Object.keys(window.WALLS)); const want = process.argv.slice(2); const names = all.filter((n) => !want.length || want.some((q) => n.startsWith(q)));
for (const n of names) { const t = Date.now(); const out = await p.evaluate((n) => window.paintWall(n), n); out.forEach((d, i) => writeFileSync(path.join(here, "tex", `${n}${i ? "-h" : ""}.png`), Buffer.from(d.split(",")[1], "base64"))); console.log(n, Date.now() - t, "ms"); }
writeFileSync(path.join(here, "tex", "atlas.png"), Buffer.from((await p.evaluate(() => window.atlas())).split(",")[1], "base64")); await b.close();
