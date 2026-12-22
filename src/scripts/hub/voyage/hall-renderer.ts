// Draws one frame of the library on the GPU: a small map of what the candles light, the baked pieces
// from back to front in that light, the armillary's real rings, loose leaves, then everything made of
// light alone, bloom and the finish.

import { breathe, type Gpu, type Program, type Target } from "./gl-core";
import { createBloom, createInstances, createSmoothTarget, type SmoothTarget } from "./gpu-kit";
import { BALL_STRIDE, buildBall } from "./hall-ball";
import { LEAF_STRIDE, LIGHT_STRIDE, MAX_LEAVES, MAX_SPARKS, MOVING_CARDS, STRIDE, uvOf, type Flame, type HallLayout, type HallSet, type Rgb } from "./hall-core";
import type { QualityStep } from "./governor-core";
import screen from "./shaders/screen.vert.glsl?raw";
import ballFragment from "./shaders/hall/ball.frag.glsl?raw";
import ballVertex from "./shaders/hall/ball.vert.glsl?raw";
import ballCardFragment from "./shaders/hall/ballcard.frag.glsl?raw";
import ballCardVertex from "./shaders/hall/ballcard.vert.glsl?raw";
import cardsFragment from "./shaders/hall/cards.frag.glsl?raw";
import cardsVertex from "./shaders/hall/cards.vert.glsl?raw";
import finish from "./shaders/hall/finish.frag.glsl?raw";
import lampsFragment from "./shaders/hall/lamps.frag.glsl?raw";
import leavesFragment from "./shaders/hall/leaves.frag.glsl?raw";
import leavesVertex from "./shaders/hall/leaves.vert.glsl?raw";
import lightsFragment from "./shaders/hall/lights.frag.glsl?raw";
import lightsVertex from "./shaders/hall/lights.vert.glsl?raw";
import page from "./shaders/hall/page.glsl?raw";
import skyFragment from "./shaders/hall/sky.frag.glsl?raw";
import skyVertex from "./shaders/hall/sky.vert.glsl?raw";

const DUST = 90;

/** Everything about a frame that is not geometry. Colours are linear light, places are page px. */
export interface HallLook {
  t: number;
  /** Page y of the canvas's top edge, scroll position and height of the reader's window. */
  top: number;
  scroll: number;
  windowHeight: number;
  moon: Rgb;
  candle: Rgb;
  airTop: Rgb;
  airLow: Rgb;
  /** x, y, power, burning share of the lamps in sight; those of the page's strips last. */
  lamps: Float32Array;
  lampCount: number;
  firstStrip: number;
  /** Burning share of every lamp of the layout. */
  levels: Float32Array;
  /** 0 to 8 the medallions, 9 the violet book, 10 the great book, 11 the blue book. */
  glow: Float32Array;
  /** Cards that move: first those on the ledge, then those in the air. */
  moving: Float32Array;
  onLedge: number;
  movingCount: number;
  leaves: Float32Array;
  leafCount: number;
  sparks: Float32Array;
  sparkCount: number;
  stars: number;
  cloud: number;
  rain: number;
  snow: number;
  flash: number;
  fall: readonly [number, number, number, number];
  draught: number;
  dust: number;
  /** Middle on the page and radius of the armillary, its three rotations, and the warm light on it. */
  ball: { x: number; y: number; r: number; turn: readonly number[]; warm: number };
  /** Middle and half size of up to five groups of words that stand on the scene. */
  words: Float32Array;
}

export interface HallRenderer {
  /** `cssWidth` x `cssHeight` page px on `width` x `height` device px. */
  resize(width: number, height: number, cssWidth: number, cssHeight: number, quality: QualityStep): void;
  setHall(layout: HallLayout, height: number): void;
  render(look: HallLook): void;
  gpuMs(): number | null;
  dispose(): void;
}

/** The lamps' map has one texel for this many page px. */
const LAMP_TEXEL = 8;
const LEAF_COLUMNS = 8;
const LEAF_ROWS = 6;
/** One frame in this many is timed on the GPU. */
const TIMED_EVERY = 20;
/** Shafts of moonlight: from, to, half widths, strength. The last one falls on the compass. */
const SHAFTS: readonly (readonly [number, number, number, number, number, number, number, number])[] = [
  [-728, 90, -78, 600, 150, 230, 0.15, 0.1],
  [702, 120, 232, 760, 120, 240, 0.045, 0.7],
];

export async function createHallRenderer(gpu: Gpu, set: HallSet, images: readonly ImageBitmap[]): Promise<HallRenderer> {
  const { gl } = gpu;
  const onPage = (vertex: string, fragment: string) => gpu.program(page + vertex, page + fragment);
  // The shared vertex shader of whole-screen passes has its own header; only the fragment part knows the page.
  const [pLamps, pSky, pCards, pLeaves, pLights, pBall, pBallCard, pFinish] = await Promise.all([
    gpu.program(screen, page + lampsFragment),
    onPage(skyVertex, skyFragment),
    onPage(cardsVertex, cardsFragment),
    onPage(leavesVertex, leavesFragment),
    onPage(lightsVertex, lightsFragment),
    onPage(ballVertex, ballFragment),
    onPage(ballCardVertex, ballCardFragment),
    gpu.program(screen, page + finish),
  ]);

  const blank = gpu.vertexArray();
  gl.bindVertexArray(blank);
  gl.disable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const triangle = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  const [sheetW, sheetH] = set.size;
  /** The first half of the pictures holds colour, the second light. */
  const upload = async (part: number) => {
    const array = gpu.texture({ width: sheetW, height: sheetH, layers: set.sheets, format: "rgba8", levels: 2 });
    for (let i = 0; i < set.sheets; i += 1) {
      const image = images[part * set.sheets + i];
      gl.bindTexture(array.target, array.id);
      gl.texSubImage3D(array.target, 0, 0, 0, i, sheetW, sheetH, 1, gl.RGBA, gl.UNSIGNED_BYTE, image);
      image.close();
      await breathe();
    }
    gl.bindTexture(array.target, array.id);
    gl.generateMipmap(array.target);
    return array;
  };
  const colour = await upload(0);
  const light = await upload(1);

  const still = createInstances(gpu, blank, STRIDE, 1);
  const moving = createInstances(gpu, blank, STRIDE, MOVING_CARDS);
  const panes = createInstances(gpu, blank, LIGHT_STRIDE, 1);
  const lights = createInstances(gpu, blank, LIGHT_STRIDE, 1);
  const sparks = createInstances(gpu, blank, LIGHT_STRIDE, MAX_SPARKS);

  /* The leaf: one small grid, drawn once per leaf. */
  const leafArray = gpu.vertexArray();
  const leafGrid: number[] = [];
  const leafFaces: number[] = [];
  for (let j = 0; j <= LEAF_ROWS; j += 1) {
    for (let i = 0; i <= LEAF_COLUMNS; i += 1) {
      leafGrid.push(i / LEAF_COLUMNS, j / LEAF_ROWS);
      if (i === 0 || j === 0) continue;
      const at = j * (LEAF_COLUMNS + 1) + i;
      leafFaces.push(at, at - 1, at - LEAF_COLUMNS - 1, at - 1, at - LEAF_COLUMNS - 2, at - LEAF_COLUMNS - 1);
    }
  }
  gl.bindVertexArray(leafArray);
  gpu.buffer(new Float32Array(leafGrid));
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const leafBuffer = gpu.buffer(new Float32Array(MAX_LEAVES * LEAF_STRIDE), gl.DYNAMIC_DRAW);
  for (let i = 0; i < LEAF_STRIDE / 4; i += 1) {
    gl.enableVertexAttribArray(i + 1);
    gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, LEAF_STRIDE * 4, i * 16);
    gl.vertexAttribDivisor(i + 1, 1);
  }
  gpu.indices(new Uint16Array(leafFaces));
  gl.bindVertexArray(blank);

  /* The armillary: drawn with its own depth and smooth edges, then laid on the scene as a card. */
  const ballShape = buildBall();
  const ballArray = gpu.vertexArray();
  gl.bindVertexArray(ballArray);
  gpu.buffer(ballShape.vertices);
  for (let i = 0; i < 2; i += 1) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, BALL_STRIDE * 4, i * 16);
  }
  gpu.indices(ballShape.indices);
  gl.bindVertexArray(blank);

  const bloom = await createBloom(gpu, blank);
  const watch = gpu.stopwatch();
  let frames = 0;
  let width = 0;
  let height = 0;
  let outWidth = 0;
  let outHeight = 0;
  let cssW = 1;
  let cssH = 1;
  let scene: Target | null = null;
  let lampMap: Target | null = null;
  let ballTarget: SmoothTarget | null = null;
  let hall: HallLayout | null = null;
  let hallHeight = 1;
  let lightCount = 0;
  /** Flames of the far wall come first among the lights: what stands in the strips hides them. */
  let farFlames = 0;

  const view = (program: Program, look: HallLook) => {
    program.use();
    gl.uniform4f(program.at("uView"), cssW, cssH, look.top, look.scroll);
    gl.uniform1f(program.at("uTime"), look.t);
  };

  const drawLamps = (look: HallLook) => {
    if (!lampMap) return;
    view(pLamps, look);
    gl.uniform4fv(pLamps.at("uLamp"), look.lamps);
    gl.uniform1i(pLamps.at("uCount"), look.lampCount);
    gl.uniform1i(pLamps.at("uStrip"), look.firstStrip);
    gpu.draw(lampMap, lampMap.width, lampMap.height);
    triangle();
  };

  const drawBall = (look: HallLook) => {
    if (!ballTarget) return;
    view(pBall, look);
    gl.uniformMatrix3fv(pBall.at("uTurn"), false, look.ball.turn);
    gl.uniform3fv(pBall.at("uMoon"), look.moon);
    gl.uniform3fv(pBall.at("uCandle"), look.candle);
    gl.uniform1f(pBall.at("uWarm"), look.ball.warm);
    ballTarget.begin();
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.bindVertexArray(ballArray);
    gl.drawElements(gl.TRIANGLES, ballShape.indices.length, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(blank);
    gl.disable(gl.DEPTH_TEST);
    ballTarget.end();
  };

  const ballInSight = (look: HallLook) => {
    const y = look.ball.y - look.top;
    return y + look.ball.r * 1.2 > 0 && y - look.ball.r * 1.2 < cssH;
  };

  const prepareCards = (look: HallLook) => {
    if (!lampMap) return;
    view(pCards, look);
    gpu.bind(pCards, { uColour: colour, uLight: light, uLamps: lampMap });
    gl.uniform2f(pCards.at("uPixel"), 1 / width, 1 / height);
    gl.uniform3fv(pCards.at("uMoon"), look.moon);
    gl.uniform3fv(pCards.at("uCandle"), look.candle);
    gl.uniform3fv(pCards.at("uAirTop"), look.airTop);
    gl.uniform3fv(pCards.at("uAirLow"), look.airLow);
    gl.uniform1f(pCards.at("uPageEnd"), hallHeight);
    gl.uniform1fv(pCards.at("uGlow"), look.glow);
  };

  const prepareLights = (look: HallLook) => {
    if (!lampMap) return;
    view(pLights, look);
    gpu.bind(pLights, { uLamps: lampMap });
    gl.uniform4fv(pLights.at("uLevels"), look.levels);
    gl.uniform3fv(pLights.at("uMoon"), look.moon);
    gl.uniform1f(pLights.at("uDust"), look.dust);
    gl.uniform1f(pLights.at("uDraught"), look.draught);
  };

  const drawScene = (look: HallLook) => {
    if (!scene || !lampMap || !hall) return;
    gpu.draw(scene, width, height);
    gl.clearColor(look.airLow[0], look.airLow[1], look.airLow[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    view(pSky, look);
    gpu.bind(pSky, { uColour: colour });
    gl.uniform1f(pSky.at("uStars"), look.stars);
    gl.uniform1f(pSky.at("uCloud"), look.cloud);
    gl.uniform1f(pSky.at("uRain"), look.rain);
    gl.uniform1f(pSky.at("uSnow"), look.snow);
    gl.uniform1f(pSky.at("uFlash"), look.flash);
    gl.uniform4fv(pSky.at("uFall"), look.fall);
    panes.draw(0, 1);

    gl.enable(gl.BLEND);
    prepareCards(look);
    still.draw(0, hall.behindBall);
    if (ballTarget && ballInSight(look)) {
      view(pBallCard, look);
      gpu.bind(pBallCard, { uSource: ballTarget.flat });
      gl.uniform4f(pBallCard.at("uBall"), look.ball.x, look.ball.y, look.ball.r, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      prepareCards(look);
    }
    still.draw(hall.behindBall, hall.behindStrips - hall.behindBall);
    prepareLights(look);
    lights.draw(0, farFlames);
    prepareCards(look);
    still.draw(hall.behindStrips, hall.behindVolumes - hall.behindStrips);
    moving.fill(look.moving, look.movingCount);
    moving.draw(0, look.onLedge);
    gl.disable(gl.BLEND);
    if (hall.skies.length > 1) {
      view(pSky, look);
      gpu.bind(pSky, { uColour: colour });
      panes.draw(1, hall.skies.length - 1);
      prepareCards(look);
    }
    gl.enable(gl.BLEND);
    still.draw(hall.behindVolumes, hall.count - hall.behindVolumes);
    moving.draw(look.onLedge, look.movingCount - look.onLedge);

    if (look.leafCount > 0) {
      view(pLeaves, look);
      gpu.bind(pLeaves, { uColour: colour, uLamps: lampMap });
      gl.uniform2f(pLeaves.at("uPixel"), 1 / width, 1 / height);
      gl.uniform3fv(pLeaves.at("uMoon"), look.moon);
      gl.uniform3fv(pLeaves.at("uCandle"), look.candle);
      gl.bindBuffer(gl.ARRAY_BUFFER, leafBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, look.leaves, 0, look.leafCount * LEAF_STRIDE);
      gl.bindVertexArray(leafArray);
      gl.drawElementsInstanced(gl.TRIANGLES, leafFaces.length, gl.UNSIGNED_SHORT, 0, look.leafCount);
      gl.bindVertexArray(blank);
    }

    prepareLights(look);
    lights.draw(farFlames, lightCount - farFlames);
    sparks.fill(look.sparks, look.sparkCount);
    sparks.draw(0, look.sparkCount);
    gl.disable(gl.BLEND);
  };

  const drawFinish = (look: HallLook) => {
    if (!scene || !lampMap) return;
    view(pFinish, look);
    gpu.bind(pFinish, { uScene: scene, uBloom: bloom.levels[0] ?? scene, uLamps: lampMap });
    gl.uniform1f(pFinish.at("uBloomGain"), bloom.levels.length > 0 ? 0.2 : 0);
    gl.uniform3fv(pFinish.at("uCandle"), look.candle);
    gl.uniform4f(pFinish.at("uWindow"), look.scroll, look.windowHeight, 34, 0);
    gl.uniform4fv(pFinish.at("uWords"), look.words);
    gpu.draw(null, outWidth, outHeight);
    triangle();
  };

  const makeBallTarget = () => {
    const size = Math.round((ballSize * width) / cssW);
    return createSmoothTarget(gpu, size, size);
  };
  let ballSize = 0;

  return {
    resize(nextWidth, nextHeight, cssWidth, cssHeight, quality) {
      const full = quality.tier === "full";
      outWidth = nextWidth;
      outHeight = nextHeight;
      cssW = cssWidth;
      cssH = cssHeight;
      width = Math.max(2, Math.round(nextWidth * quality.scale));
      height = Math.max(2, Math.round(nextHeight * quality.scale));
      gpu.free(...[scene, lampMap].filter((target) => target !== null));
      const format = "r11g11b10f";
      scene = gpu.target({ width, height, format });
      lampMap = gpu.target({ width: Math.ceil(cssW / LAMP_TEXEL), height: Math.ceil(cssH / LAMP_TEXEL), format: "rgba16f" });
      bloom.resize(width, height, full);
      ballTarget?.dispose();
      ballTarget = ballSize > 0 ? makeBallTarget() : null;
    },

    setHall(next, pageHeight) {
      hall = next;
      hallHeight = pageHeight;
      still.reset(next.still);
      const sky = new Float32Array(next.skies.length * LIGHT_STRIDE);
      next.skies.forEach(({ box, rate, kind }, i) => {
        const name = `sky-${kind}` as const;
        const { css } = set.plates[name];
        // The pane shows a part of its picture with the picture's own proportions, around the moon.
        const share = Math.min(1, (box.w / box.h) * (css[1] / css[0]));
        const from = kind === "dome" ? 0 : Math.min(1 - share, Math.max(0, 0.53 - share / 2));
        const part = kind === "dome" ? ([0, 0, 1, 1] as const) : ([from, 0, from + share, 1] as const);
        sky.set([box.x, box.y, box.w, box.h, ...uvOf(set, name, part), set.plates[name].s, rate, kind === "dome" ? 0 : kind === "moon" ? 1 : 2, i], i * LIGHT_STRIDE);
      });
      panes.reset(sky);
      const own: number[] = [];
      const light = (flame: Flame, i: number) => own.push(flame.x, flame.y, flame.size, 0, 0, 0, 0, 0, 0, flame.rate, flame.lamp, (i * 0.618) % 1);
      next.flames.forEach((flame, i) => flame.rate !== 1 && light(flame, i));
      farFlames = own.length / LIGHT_STRIDE;
      for (const [x0, y0, x1, y1, w0, w1, strength, seed] of SHAFTS) own.push(x0, y0, x1, y1, w0, w1, strength, seed, 1, 1, 0, seed);
      own.push(32, pageHeight - 860, 0, pageHeight - 150, 90, 200, 0.12, 0.4, 1, 1, 0, 0.4);
      next.flames.forEach((flame, i) => flame.rate === 1 && light(flame, i));
      for (let i = 0; i < DUST; i += 1) own.push((i * 0.7549) % 1, (i * 0.5698) % 1, (i * 0.3177) % 1, (i * 0.8191) % 1, 0, 0, 0, 0, 2, 1, 0, 0);
      lights.reset(new Float32Array(own));
      lightCount = own.length / LIGHT_STRIDE;
    },

    render(look) {
      if (!scene || !hall) return;
      const timed = frames++ % TIMED_EVERY === 0;
      if (timed) watch?.start();
      const size = look.ball.r * 2 * 1.12;
      if (Math.abs(size - ballSize) > 0.5) {
        ballSize = size;
        ballTarget?.dispose();
        ballTarget = makeBallTarget();
      }
      drawLamps(look);
      if (ballInSight(look)) drawBall(look);
      drawScene(look);
      if (scene) bloom.render(scene, 0.55, 0.8);
      drawFinish(look);
      if (timed) watch?.stop();
    },

    gpuMs: () => watch?.read() ?? null,
    dispose() {
      ballTarget?.dispose();
      gpu.dispose();
    },
  };
}
