// node poster.mjs [address of the running site]: the top of the ride, still and without the interface, as the picture shown until the first live frame
import { createRequire } from "node:module"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../../", import.meta.url)), site = process.argv[2] ?? "http://localhost:4321/"; const require = createRequire(import.meta.url); const puppeteer = require("puppeteer").default ?? require("puppeteer"), sharp = require("sharp"); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ channel: "chrome", headless: true, userDataDir: mkdtempSync(path.join(tmpdir(), "nv-")), args: ["--use-angle=d3d11", "--hide-scrollbars", "--force_high_performance_gpu"], defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 } });
try {
  const p = await b.newPage(); await p.evaluateOnNewDocument(() => { localStorage.setItem("piichan-novels:profiles", JSON.stringify([{ id: "guest", name: "ผู้อ่านทดสอบ", avatar: "👤" }])); localStorage.setItem("piichan-novels:active-profile-id", "guest"); });
  await p.goto(`${site}?theme=skyglass&hour=22&weather=clear&journey=0`, { waitUntil: "load" }); await p.waitForSelector("canvas[data-voyage][data-shown]", { timeout: 25000 }); await wait(3000);
  await p.addStyleTag({ content: ".hub-shell, .hub-page > *:not([id$=bg-container]) { visibility: hidden !important }" }); await wait(300);
  const info = await sharp(await p.screenshot({ type: "png" })).avif({ quality: 52, effort: 6 }).toFile(`${root}public/assets/hub/voyage/skyglass/skyglass-poster.avif`); console.log("poster", info.size);
} finally { await b.close(); }
