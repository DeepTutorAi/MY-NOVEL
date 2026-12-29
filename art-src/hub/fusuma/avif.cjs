// node avif.cjs [names or prefixes...]: the pictures of pack/ as AVIF in the site's folder.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const out = path.join(__dirname, "../../../public/assets/hub/voyage/fusuma/");
/** The leaves of autumn cover their walls so densely that they hide more of the encoder's work. */
const quality = (name) => (name.endsWith("-rise") ? 55 : name.startsWith("autumn") ? 46 : name === "pieces" ? 82 : name === "fuji" ? 66 : 56);

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const want = process.argv.slice(2);
  const names = fs.readdirSync(path.join(__dirname, "pack")).filter((file) => file.endsWith(".png")).map((file) => file.slice(0, -4)).filter((name) => !want.length || want.some((start) => name.startsWith(start)));
  let sum = 0;
  // Two at a time: the encoder already uses every core for one picture.
  const next = async () => {
    for (let name = names.shift(); name; name = names.shift()) {
      const picture = sharp(path.join(__dirname, "pack", `${name}.png`));
      const { size } = await (name.endsWith("-rise") ? picture.greyscale() : picture).avif({ quality: quality(name), effort: 5, chromaSubsampling: "4:4:4" }).toFile(`${out}${name}.avif`);
      sum += size;
      console.log(name, Math.round(size / 1024), "KB");
    }
  };
  await Promise.all([next(), next()]);
  console.log("total", Math.round(sum / 1024), "KB");
})();
