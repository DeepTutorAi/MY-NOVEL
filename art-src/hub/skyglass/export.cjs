// node export.cjs: the packed plates as AVIF with their list, into the site's folder
const sharp = require("sharp"), fs = require("fs"), path = require("path");
const here = __dirname, out = path.join(here, "../../../public/assets/hub/voyage/skyglass"); fs.mkdirSync(out, { recursive: true });
const CLOUDS = ["plain", "tall-a", "tall-b", "roll-a", "roll-b", "veil"], PIECES = ["glasshouse", "tree-a", "tree-b", "hizumi", "ruin", "bridge", "capsule"];
const Q = { plain: 58, veil: 46 }, put = async (from, name, quality, scale = 1) => {
  const m = await sharp(from).metadata(); await sharp(from).resize(Math.round(m.width * scale)).avif({ quality, alphaQuality: 62, effort: 6, chromaSubsampling: "4:4:4" }).toFile(path.join(out, name)); return [m.width, m.height, fs.statSync(path.join(out, name)).size];
};
(async () => {
  const list = {}; let sum = 0, gpu = 0;
  for (const n of CLOUDS) { const from = `${here}/plates/${n}.png`, [w, h, b] = await put(from, `${n}.avif`, Q[n] ?? 50); list[n] = { shares: `${n}.avif`, own: null, w: 1, h: +(h / w).toFixed(5), below: 0 }; sum += b; gpu += w * h * 5.33; console.log(n, w, h, b); }
  for (const n of PIECES) { const j = JSON.parse(fs.readFileSync(`${here}/plates/${n}.json`)), [w, h, a] = await put(`${here}/plates/${n}-a.png`, `${n}.avif`, 56), [, , b] = await put(`${here}/plates/${n}-b.png`, `${n}-own.avif`, 52); list[n] = { shares: `${n}.avif`, own: `${n}-own.avif`, w: j.w, h: j.h, below: +(j.below / j.h).toFixed(4) }; sum += a + b; gpu += w * h * 10.67; console.log(n, w, h, a, b); }
  fs.writeFileSync(path.join(out, "plates.json"), JSON.stringify(list, null, 1) + "\n"); console.log(`${(sum / 1024).toFixed(0)} KB, ${(gpu / 1e6).toFixed(1)} MB on the GPU`);
})();
