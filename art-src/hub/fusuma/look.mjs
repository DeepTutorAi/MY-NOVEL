// The painted rooms with the site's own engine, without the page.
//   node look.mjs                  all places on one sheet: shots/rooms.jpg
//   node look.mjs <z> [w h dpr]    one place on the way, 0 to 16.65 metres: shots/z<z>.png
//   node look.mjs stills           the still pictures for phones, paused pages and the first moment, into the site's folder
import { createRequire } from "node:module";
import { createReadStream, existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../../..");
const require = createRequire(path.join(root, "package.json"));
const puppeteer = require("puppeteer").default ?? require("puppeteer");
const sharp = require("sharp");
const esbuild = createRequire(require.resolve("tsx/package.json"))("esbuild");
const art = path.join(root, "public/assets/hub/voyage/fusuma");

/** Where the page stands still: the four rooms, and the open doors at the end. A wide picture is the live scene's own view;
    a tall one looks past the middle of the room, to where the plants are. In the first the beam lies behind the top bar and
    the title on gold; the last is laid from the bottom of the window, so the mountain stands over the footer. */
const WIDE = [
  { z: 0 },
  { z: 4.5 },
  { z: 9.5 },
  { z: 14.05 },
  { z: 16.65, dawn: 0.6, t: 52, ground: 0.72 },
].map((pose) => ({ w: 1920, h: 1080, ...pose }));
const TALL = [
  { z: 0, focal: 600, turn: [0.36, -0.303], x: 0 },
  { z: 4.6, focal: 640, turn: [-0.42, -0.02], x: 0.2 },
  { z: 9.5, focal: 620, turn: [0.46, 0.04], x: -0.2 },
  { z: 14.05, focal: 660, turn: [-0.36, 0], x: 0.2 },
  { z: 16.65, focal: 640, turn: [0.09, 0.31], dawn: 0.6, t: 52 },
].map((pose) => ({ w: 390, h: 844, candle: [0.6, 0.35], ...pose }));

const [mode = "sheet", ...size] = process.argv.slice(2);
const raw = {
  name: "raw",
  setup(build) {
    build.onResolve({ filter: /\?raw$/ }, ({ path: file, resolveDir }) => ({ path: path.join(resolveDir, file.slice(0, -4)), namespace: "raw" }));
    build.onLoad({ filter: /.*/, namespace: "raw" }, async ({ path: file }) => ({ contents: (await import("node:fs")).readFileSync(file, "utf8"), loader: "text" }));
  },
};
const made = await esbuild.build({ entryPoints: [path.join(here, "look.ts")], bundle: true, format: "iife", globalName: "Rooms", write: false, plugins: [raw], logLevel: "error" });

const files = http
  .createServer((request, response) => {
    const url = decodeURI(request.url.split("?")[0]);
    if (url === "/") return response.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>rooms</title>");
    const file = path.join(art, url);
    if (!file.startsWith(art) || !existsSync(file)) return response.writeHead(404).end();
    response.writeHead(200);
    createReadStream(file).pipe(response);
  })
  .listen(0, "127.0.0.1");
await new Promise((resolve) => files.on("listening", resolve));
const base = `http://127.0.0.1:${files.address().port}/`;
const browser = await puppeteer.launch({ channel: "chrome", headless: true, userDataDir: mkdtempSync(path.join(tmpdir(), "nv-")), args: ["--use-angle=d3d11", "--force_high_performance_gpu"], protocolTimeout: 90000 });

try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 900)));
  page.on("console", (message) => message.type() === "error" && !message.text().includes("404") && console.log("ERROR", message.text().slice(0, 900)));
  await page.goto(base);
  await page.addScriptTag({ content: made.outputFiles[0].text });
  await page.evaluate(async (from) => {
    window.canvas = document.body.appendChild(document.createElement("canvas"));
    window.rooms = await window.Rooms.start(window.canvas, from);
  }, base);
  /** One picture as PNG. The paint of a room fades in, so the second drawing, later by its own clock, is the one that counts. */
  const take = async (pose, dpr) => {
    const url = await page.evaluate(
      ([at, ratio]) => {
        window.rooms.draw({ ...at, t: (at.t ?? 40) + 60 }, ratio);
        window.rooms.draw({ ...at, t: (at.t ?? 40) + 120 }, ratio);
        return window.canvas.toDataURL("image/png");
      },
      [pose, dpr],
    );
    return Buffer.from(url.split(",")[1], "base64");
  };
  mkdirSync(path.join(here, "shots"), { recursive: true });
  if (mode === "stills") {
    for (const [kind, poses, dpr, quality] of [["wide", WIDE, 1, 52], ["tall", TALL, 2, 46]]) {
      for (const [i, pose] of poses.entries()) {
        const info = await sharp(await take(pose, dpr)).avif({ quality, effort: 5 }).toFile(path.join(art, `still-${kind}-${i}.avif`));
        console.log(kind, i, `${info.width} x ${info.height}`, Math.round(info.size / 1024), "KB");
      }
    }
  } else if (mode === "sheet") {
    const wide = await Promise.all((await inTurn(WIDE, (pose) => take(pose, 0.5))).map((png) => sharp(png).resize(768).toBuffer()));
    const tall = await Promise.all((await inTurn(TALL, (pose) => take(pose, 1))).map((png) => sharp(png).resize(300).toBuffer()));
    const at = [...wide.map((input, i) => ({ input, left: (i % 2) * 776, top: Math.floor(i / 2) * 440 })), ...tall.map((input, i) => ({ input, left: 1560 + i * 308, top: 0 }))];
    await sharp({ create: { width: 3100, height: 1312, channels: 3, background: "#111" } }).composite(at).jpeg({ quality: 88 }).toFile(path.join(here, "shots", "rooms.jpg"));
  } else {
    const [w = 1536, h = 730, dpr = 1.25] = size.map(Number);
    writeFileSync(path.join(here, "shots", `z${mode}.png`), await take({ z: Number(mode), w, h }, dpr));
  }
} finally {
  await browser.close();
  files.close();
  files.closeAllConnections();
}

/** The one canvas draws one picture after another. */
async function inTurn(list, make) {
  const out = [];
  for (const item of list) out.push(await make(item));
  return out;
}
