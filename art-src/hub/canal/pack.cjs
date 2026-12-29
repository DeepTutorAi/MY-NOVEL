// Packs finished plates into public/assets/hub/voyage/firefly as 4:4:4 AVIF plus plates.json.
const fs = require("node:fs"), path = require("node:path"), sharp = require("sharp");
const OUT = path.join(__dirname, "out"), DEST = path.join(__dirname, "../../../public/assets/hub/voyage/firefly/");
const CUT = new Set(["bow", "branch-near", "lily"]); const LONG = { "far-bank": 1440, "branch-near": 900, bow: 1400, bloom: 720 }, Q = { "far-bank": 42, "branch-near": 46, bow: 66, bloom: 58, lily: 50 };
(async () => {
  const manifest = JSON.parse(fs.existsSync(DEST + "plates.json") ? fs.readFileSync(DEST + "plates.json", "utf8") : "{}"); let total = 0;
  for (const name of process.argv.slice(2)) {
    const meta = JSON.parse(fs.readFileSync(path.join(OUT, name + ".json"), "utf8")); let img = sharp(path.join(OUT, name + ".png")).ensureAlpha();
    let m = await img.metadata();
    if (!CUT.has(name)) {  // clear margin all round, so mipmaps never bleed at the card edge
      const p = Math.round(Math.max(m.width, m.height) * .018); const sx = meta.w / m.width, sy = meta.h / m.height;
      img = sharp(await img.extend({ top: p, bottom: 0, left: p, right: p, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer());
      const w = meta.w + 2 * p * sx, h = meta.h + p * sy; meta.points = meta.points.map(([u, v, d]) => [+((u * meta.w + p * sx) / w).toFixed(3), +(v * meta.h / h).toFixed(3), d]);
      meta.ground = +(meta.ground * meta.h / h).toFixed(4); meta.w = +w.toFixed(2); meta.h = +h.toFixed(2); m = await img.metadata();
    }
    const long = LONG[name] ?? 1280;
    img = img.resize({ width: m.width >= m.height ? Math.min(long, m.width) : undefined, height: m.height > m.width ? Math.min(long, m.height) : undefined });
    if (name === "branch-near") img = sharp(await img.png().toBuffer()).blur(5);
    const info = await img.avif({ quality: Q[name] ?? (name.startsWith("lamphu") ? 38 : name.startsWith("nipa") ? 42 : 56), chromaSubsampling: "4:4:4", effort: 6 }).toFile(DEST + name + ".avif"); total += info.size;
    const slot = manifest.plates ?? manifest; slot[name] = meta; console.log(name, `${info.width}x${info.height}`, (info.size / 1024).toFixed(0) + " KB", meta.w, meta.h, meta.points.length, "points");
  }
  manifest.encoding ??= "sqrt"; fs.writeFileSync(DEST + "plates.json", JSON.stringify(manifest)); console.log("total", (total / 1024).toFixed(0), "KB");
})();
