// node land.mjs: paints the open country behind the last doors into pack/fuji.png. Light is stored as (value / RANGE) ^ (1 / 2.2).
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, "../../../package.json"));
const puppeteer = require("puppeteer").default ?? require("puppeteer");
const W = 2048;
const H = 1024;

const browser = await puppeteer.launch({ channel: "chrome", headless: true, userDataDir: mkdtempSync(path.join(tmpdir(), "nv-")), protocolTimeout: 90000 });
const page = await browser.newPage();
await page.setContent("<canvas></canvas>");
const url = await page.evaluate(
  ([fragment, w, h]) => {
    const canvas = document.querySelector("canvas");
    canvas.width = w;
    canvas.height = h;
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, alpha: false });
    const program = gl.createProgram();
    const vertex = "#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0,1);}";
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.uniform2f(gl.getUniformLocation(program, "uSize"), w, h);
    gl.viewport(0, 0, w, h);
    // In strips: one long draw would trip the graphics driver's watchdog on a slow card.
    gl.enable(gl.SCISSOR_TEST);
    for (let y = 0; y < h; y += 128) {
      gl.scissor(0, y, w, 128);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.finish();
    }
    return canvas.toDataURL("image/png");
  },
  [readFileSync(path.join(here, "land.frag.glsl"), "utf8"), W, H],
);
await browser.close();
mkdirSync(path.join(here, "pack"), { recursive: true });
writeFileSync(path.join(here, "pack", "fuji.png"), Buffer.from(url.split(",")[1], "base64"));
