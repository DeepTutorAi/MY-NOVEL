// node avif.cjs: the sky as the page loads it
const path = require("node:path"), sharp = require("sharp");
sharp(path.join(__dirname, "sky.png")).avif({ quality: 66, effort: 6, chromaSubsampling: "4:4:4" }).toFile(path.join(__dirname, "../../../public/assets/hub/voyage/constellation/sky.avif")).then((i) => console.log(i.width, i.height, Math.round(i.size / 1024) + " KB"));
