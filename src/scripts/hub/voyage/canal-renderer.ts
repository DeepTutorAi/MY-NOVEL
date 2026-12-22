// Draws one frame of the canal on the GPU: the ripple field, the mirrored view (half size), the
// scene into a float target, then bloom and the finish. Both views draw the solid cores of the
// plates first, near to far with depth, so everything behind a crown is skipped; sky and water
// fill what is left, and the soft edges, lights and mist blend over it from far to near.

import { MIRROR_WIDEN, FOV_Y, eyeBasis, viewProjection, type Eye } from "./camera-core";
import { PLATES, STRIDE, lowerBound, type Instances, type PlateSet } from "./canal-core";
import { breathe, type Gpu, type Program, type Target, type Texture } from "./gl-core";
import { createBloom } from "./gpu-kit";
import type { LoadedPlates } from "./plates";
import type { Swarm } from "./swarm";
import air from "./shaders/air.glsl?raw";
import airMap from "./shaders/airmap.frag.glsl?raw";
import boatFragment from "./shaders/boat.frag.glsl?raw";
import boatVertex from "./shaders/boat.vert.glsl?raw";
import cardsFragment from "./shaders/cards.frag.glsl?raw";
import cardsVertex from "./shaders/cards.vert.glsl?raw";
import copy from "./shaders/copy.frag.glsl?raw";
import flameFragment from "./shaders/flame.frag.glsl?raw";
import finish from "./shaders/finish.frag.glsl?raw";
import noise from "./shaders/noise.frag.glsl?raw";
import ripple from "./shaders/ripple.frag.glsl?raw";
import shaft from "./shaders/shaft.frag.glsl?raw";
import screen from "./shaders/screen.vert.glsl?raw";
import sky from "./shaders/sky.frag.glsl?raw";
import waterFragment from "./shaders/water.frag.glsl?raw";
import waterVertex from "./shaders/water.vert.glsl?raw";

export type Rgb = readonly [number, number, number];

/** A push on the ripple field: a touch, a fish, the boat's bow. */
export interface Drop {
  x: number;
  z: number;
  radius: number;
  push: number;
}

/** Everything about a frame that is not geometry. Colours are linear light. */
export interface Look {
  t: number;
  eye: Eye;
  moonDir: Rgb;
  moon: Rgb;
  airLow: Rgb;
  airHigh: Rgb;
  accent: Rgb;
  /** 0..1, how much of the attended story's colour is in the air. */
  accentShare: number;
  window: Rgb;
  lantern: Rgb;
  flicker: number;
  mist: readonly [low: number, falloff: number, even: number, sheets: number];
  chop: number;
  wind: number;
  stars: number;
  cloud: number;
  rain: number;
  shafts: number;
  meteor: readonly [azimuth: number, height: number, progress: number, length: number];
  /** x, z, light and dimming per house, up to eight. */
  houses: Float32Array;
  /** Offset of the boat against the eye, in metres. */
  swing: readonly [number, number];
  /** Direction of the far end of the canal and the strength of the light in its mist. */
  core: Rgb;
  coreLight: number;
  /** Boxes of words that stand on the scene: centre and half size in screen units, y upwards; size 0 is none. */
  words: Float32Array;
  /** Where the reader last touched the water, and how much of that is left: x, z, 1 to 0. */
  touch: readonly [number, number, number];
}

export interface CanalRenderer {
  resize(width: number, height: number, scale: number, full: boolean): void;
  setCanal(instances: Instances): void;
  render(look: Look, swarm: Swarm, drops: readonly Drop[], pondSteps: number): void;
  /** GPU time of a recent frame in ms, once per measurement; null when there is nothing new. */
  gpuMs(): number | null;
  /** Where the flame of the boat's lantern is, in world space. */
  flame(eye: Eye, swing: readonly [number, number]): Rgb;
  dispose(): void;
}

const NOISE_SIZE = 512;
const POND_TEXELS = 256;
const POND_M = 17;
const VIEW_FAR_M = 132;
const VIEW_NEAR_M = 1.3;
/** The boat's card in eye space: metres ahead, size against the plate, middle and bottom edge. */
const BOAT = { depth: 2.5, scale: 0.82, x: 0.1, bottom: -1.04 } as const;
/** Reach of the lantern's glow in the air, in metres. */
const GLOW_M = 1.2;
const AIR_FLOATS = 4 * 19;
/** Share of the fireflies drawn: per tier, and in the mirror, where water blurs them together. */
const SHARE = { full: 1, light: 0.55, mirror: 0.5 } as const;
const FLASH_WIDTH = 64;
/** One frame in this many is timed on the GPU. */
const TIMED_EVERY = 20;

const withAir = (source: string) => air + source;

export async function createCanalRenderer(gpu: Gpu, plates: LoadedPlates, layerSize: number): Promise<CanalRenderer> {
  const { gl } = gpu;
  const [pNoise, pCopy, pAir, pSky, pCards, pWater, pRipple, pBoat, pFlame, pShaft, pFinish] = await Promise.all([
    gpu.program(screen, noise),
    gpu.program(screen, copy),
    gpu.program(screen, withAir(airMap)),
    gpu.program(screen, withAir(sky)),
    gpu.program(withAir(cardsVertex), withAir(cardsFragment)),
    gpu.program(withAir(waterVertex), withAir(waterFragment)),
    gpu.program(screen, ripple),
    gpu.program(withAir(boatVertex), withAir(boatFragment)),
    gpu.program(withAir(boatVertex), withAir(flameFragment)),
    gpu.program(screen, shaft),
    gpu.program(screen, finish),
  ]);

  const airData = new Float32Array(AIR_FLOATS);
  const airBuffer = gpu.buffer(airData, gl.DYNAMIC_DRAW);
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, airBuffer);
  for (const program of [pAir, pSky, pCards, pWater, pBoat, pFlame]) {
    gl.uniformBlockBinding(program.id, gl.getUniformBlockIndex(program.id, "Air"), 0);
  }

  const blank = gpu.vertexArray();
  gl.bindVertexArray(blank);
  gl.disable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const triangle = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  const noiseTexture = gpu.target({ width: NOISE_SIZE, height: NOISE_SIZE, format: "rgba8", mips: true, wrap: "repeat" });
  gpu.draw(noiseTexture, NOISE_SIZE, NOISE_SIZE);
  pNoise.use();
  triangle();
  gl.bindTexture(gl.TEXTURE_2D, noiseTexture.id);
  gl.generateMipmap(gl.TEXTURE_2D);

  const plateSet: PlateSet = plates.set;
  const plateTexture = await stackPlates();
  // The mist colour of a pixel is the same at every depth, so it is worked out once per view.
  const airMaps = [0, 1].map(() => gpu.target({ width: 160, height: 90, format: "r11g11b10f" }));
  let pond = [0, 1].map(() => gpu.target({ width: POND_TEXELS, height: POND_TEXELS, format: "rgba16f", wrap: "repeat" }));

  /** Resamples every plate into one array texture, so a single draw call can use them all. */
  async function stackPlates(): Promise<Texture> {
    const array = gpu.texture({ width: layerSize, height: layerSize, layers: PLATES.length, format: "rgba8", mips: true });
    const framebuffer = gl.createFramebuffer();
    for (const [layer, image] of plates.images.entries()) {
      pCopy.use();
      const source = gpu.texture({ width: image.width, height: image.height, format: "rgba8", mips: true });
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, source.id);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      image.close();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, array.id, 0, layer);
      gl.viewport(0, 0, layerSize, layerSize);
      gpu.bind(pCopy, { uSource: source });
      triangle();
      gpu.free(source);
      if (layer % 3 === 2) await breathe();
    }
    gl.deleteFramebuffer(framebuffer);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, array.id);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    // The lily bed is seen almost edge on; without this it blurs. Browsers that lack it show it softer.
    const sharper = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharper) gl.texParameterf(gl.TEXTURE_2D_ARRAY, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return array;
  }

  /** Instances of one drawing order. */
  const cardList = () => {
    const array = gpu.vertexArray();
    const buffer = gpu.buffer(new Float32Array(STRIDE));
    gl.bindVertexArray(array);
    for (let i = 0; i < 3; i += 1) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(blank);
    return { array, buffer };
  };
  const farToNear = cardList();
  const nearToFar = cardList();
  let share: number = SHARE.full;
  const bloom = await createBloom(gpu, blank);
  const watch = gpu.stopwatch();
  let frames = 0;
  let swarmSteps = -1;
  let instances: Instances | null = null;
  let flashTexture: Texture | null = null;
  let glowTexture: Texture | null = null;

  let width = 0;
  let height = 0;
  let outWidth = 0;
  let outHeight = 0;
  let scene: Target | null = null;
  let mirror: Target | null = null;
  let shafts: Target | null = null;
  const pondCentre = { x: 0, z: 0 };
  let pondEnergy = 0;

  const boatCard = () => {
    const { w, h } = plateSet.bow;
    return { x: BOAT.x - (w * BOAT.scale) / 2, y: BOAT.bottom, w: w * BOAT.scale, h: h * BOAT.scale };
  };

  /** The flame on the bow's card. */
  const flameSpot = () => plateSet.bow.points[0];

  const flame: CanalRenderer["flame"] = (eye, swing) => {
    const card = boatCard();
    const [u, v] = flameSpot();
    const { right, up, forward } = eyeBasis(eye);
    const x = card.x + u * card.w + swing[0];
    const y = card.y + v * card.h + swing[1];
    const at = (i: number) => eye.at[i] + right[i] * x + up[i] * y + forward[i] * BOAT.depth;
    return [at(0), at(1), at(2)];
  };

  const fillAir = (look: Look, swarm: Swarm) => {
    const put = (row: number, rgb: Rgb, w: number) => airData.set([rgb[0], rgb[1], rgb[2], w], row * 4);
    put(0, look.eye.at, look.t);
    airData.set(look.mist, 4);
    put(2, look.moonDir, swarm.light);
    put(3, look.moon, look.chop);
    put(4, look.airLow, look.wind);
    put(5, look.airHigh, look.t);
    put(6, look.accent, look.accentShare);
    put(7, flame(look.eye, look.swing), look.flicker);
    put(8, look.lantern, 0);
    put(9, look.window, 0);
    put(10, look.core, look.coreLight);
    airData.set(look.houses, 44);
    gl.bindBuffer(gl.UNIFORM_BUFFER, airBuffer);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, airData);
  };

  /** Points the instance attributes at the first card in view; WebGL2 has no base instance. */
  const aimCards = (list: typeof farToNear, first: number) => {
    gl.bindVertexArray(list.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer);
    for (let i = 0; i < 3; i += 1) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, (first * STRIDE + i * 4) * 4);
    gl.bindVertexArray(blank);
  };

  /** Rays through the screen. The mirrored view is the same view upside down: its rays, flipped. */
  const aimRays = (program: Program, look: Look, flip: boolean) => {
    const spreadY = Math.tan(FOV_Y / 2) * (flip ? MIRROR_WIDEN : 1);
    gl.uniformMatrix3fv(program.at("uBasis"), false, basisOf(look.eye));
    gl.uniform2f(program.at("uSpread"), (spreadY * width) / height, spreadY);
    gl.uniform1f(program.at("uFlip"), flip ? -1 : 1);
  };

  const drawAir = (look: Look, flip: boolean) => {
    const map = airMaps[flip ? 1 : 0];
    gpu.draw(map, map.width, map.height);
    pAir.use();
    aimRays(pAir, look, flip);
    triangle();
    return map;
  };

  const drawSky = (look: Look, flip: boolean, pixel: number) => {
    pSky.use();
    gpu.bind(pSky, { uNoise: noiseTexture });
    aimRays(pSky, look, flip);
    gl.uniform1f(pSky.at("uPixel"), pixel);
    gl.uniform1f(pSky.at("uStars"), look.stars * (flip ? 0.7 : 1));
    gl.uniform1f(pSky.at("uCloud"), look.cloud);
    gl.uniform4fv(pSky.at("uMeteor"), look.meteor);
    gl.uniform1f(pSky.at("uDisc"), flip ? 0 : 1);
    triangle();
  };

  interface View {
    matrix: Float32Array;
    target: Target;
    mist: Texture;
    widen: number;
    share: number;
    touch: Look["touch"];
  }

  const drawCards = (view: View, list: typeof farToNear, count: number, cores: boolean) => {
    if (!flashTexture || !glowTexture || count <= 0) return;
    const { target } = view;
    pCards.use();
    gpu.bind(pCards, { uPlates: plateTexture, uNoise: noiseTexture, uFlash: flashTexture, uGlow: glowTexture, uAir: view.mist });
    gl.uniform2f(pCards.at("uScreen"), 1 / target.width, 1 / target.height);
    gl.uniformMatrix4fv(pCards.at("uView"), false, view.matrix);
    gl.uniform1f(pCards.at("uPixels"), target.height / 2 / Math.tan(FOV_Y / 2) / view.widen);
    gl.uniform1f(pCards.at("uGlowRows"), glowTexture.height / 2);
    gl.uniform1f(pCards.at("uShare"), view.share);
    gl.uniform4f(pCards.at("uTouch"), ...view.touch, 0);
    gl.uniform1f(pCards.at("uCores"), cores ? 1 : 0);
    gl.bindVertexArray(list.array);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    gl.bindVertexArray(blank);
  };

  /** Solid cores with depth, then whatever `fill` draws behind them, then the soft rest. */
  const drawView = (view: View, cards: { all: number; solid: number }, fill: () => void) => {
    gpu.draw(view.target, view.target.width, view.target.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.depthFunc(gl.LESS);
    drawCards(view, nearToFar, cards.solid, true);
    gl.depthMask(false);
    gl.depthFunc(gl.LEQUAL);
    fill();
    gl.depthFunc(gl.LESS);
    gl.enable(gl.BLEND);
    drawCards(view, farToNear, cards.all, false);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
  };

  const drawWater = (view: Float32Array, mirrorView: Float32Array, mist: Texture) => {
    if (!mirror) return;
    pWater.use();
    gpu.bind(pWater, { uMirror: mirror, uNoise: noiseTexture, uRipple: pond[0], uAir: mist });
    gl.uniform2f(pWater.at("uScreen"), 1 / width, 1 / height);
    gl.uniformMatrix4fv(pWater.at("uView"), false, view);
    gl.uniformMatrix4fv(pWater.at("uMirrorView"), false, mirrorView);
    gl.uniform4f(pWater.at("uPond"), pondCentre.x, pondCentre.z, POND_M, 1);
    gl.uniform1f(pWater.at("uRipples"), pondEnergy < 0.01 ? 0 : 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const drawBoat = (look: Look, view: Float32Array) => {
    const card = boatCard();
    const [u, v] = flameSpot();
    gl.enable(gl.BLEND);
    for (const [program, x, y, w, h] of [
      [pBoat, card.x, card.y, card.w, card.h],
      [pFlame, card.x + u * card.w - GLOW_M, card.y + v * card.h - GLOW_M, 2 * GLOW_M, 2 * GLOW_M],
    ] as const) {
      program.use();
      gl.uniformMatrix4fv(program.at("uView"), false, view);
      gl.uniformMatrix3fv(program.at("uBasis"), false, basisOf(look.eye));
      gl.uniform4f(program.at("uCard"), x, y, w, h);
      gl.uniform1f(program.at("uDepth"), BOAT.depth);
      gl.uniform2f(program.at("uSwing"), look.swing[0], look.swing[1]);
      if (program === pBoat) {
        gpu.bind(pBoat, { uPlates: plateTexture });
        gl.uniform1f(pBoat.at("uLayer"), PLATES.indexOf("bow"));
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.BLEND);
  };

  const stepPond = (look: Look, drops: readonly Drop[], steps: number) => {
    if (drops.length > 0) pondEnergy = 1;
    if (steps <= 0 || pondEnergy < 0.01) return;
    const { forward } = eyeBasis(look.eye);
    pondCentre.x = look.eye.at[0] + forward[0] * POND_M * 0.46;
    pondCentre.z = look.eye.at[2] + forward[2] * POND_M * 0.46;
    pRipple.use();
    gl.uniform4f(pRipple.at("uPond"), pondCentre.x, pondCentre.z, POND_M, 0);
    gl.uniform1f(pRipple.at("uCalm"), 0.9925);
    const list = drops.slice(0, 8);
    if (list.length > 0) gl.uniform4fv(pRipple.at("uDrops"), list.flatMap((d) => [d.x, d.z, d.radius, d.push]));
    for (let i = 0; i < steps; i += 1) {
      gl.uniform1i(pRipple.at("uCount"), i === 0 ? list.length : 0);
      gpu.draw(pond[1], POND_TEXELS, POND_TEXELS);
      gpu.bind(pRipple, { uLast: pond[0] });
      triangle();
      pond = [pond[1], pond[0]];
      pondEnergy *= 0.9925;
    }
  };

  const drawShafts = (look: Look, view: Float32Array) => {
    if (!shafts || bloom.levels.length < 2) return;
    const [mx, my, mz] = look.moonDir;
    const [x, y, w] = [0, 1, 3].map((r) => view[r] * mx + view[4 + r] * my + view[8 + r] * mz);
    pShaft.use();
    gpu.bind(pShaft, { uSource: bloom.levels[1] });
    gl.uniform3f(pShaft.at("uShaftAt"), (x / w) * 0.5 + 0.5, (y / w) * 0.5 + 0.5, w > 0.1 ? look.shafts : 0);
    gl.uniform1f(pShaft.at("uAspect"), outWidth / outHeight);
    gpu.draw(shafts, shafts.width, shafts.height);
    triangle();
  };

  const drawFinish = (look: Look) => {
    if (!scene) return;
    pFinish.use();
    gpu.bind(pFinish, { uScene: scene, uBloom: bloom.levels[0] ?? scene, uShaft: shafts ?? scene });
    gl.uniform1f(pFinish.at("uBloomGain"), bloom.levels.length > 0 ? 0.3 : 0);
    gl.uniform1f(pFinish.at("uAspect"), outWidth / outHeight);
    gl.uniform1f(pFinish.at("uRain"), look.rain);
    gl.uniform1f(pFinish.at("uTime"), look.t);
    gl.uniform4fv(pFinish.at("uWords"), look.words);
    gpu.draw(null, outWidth, outHeight);
    triangle();
  };

  return {
    resize(nextWidth, nextHeight, scale, full) {
      share = full ? SHARE.full : SHARE.light;
      outWidth = nextWidth;
      outHeight = nextHeight;
      width = Math.max(2, Math.round(nextWidth * scale));
      height = Math.max(2, Math.round(nextHeight * scale));
      gpu.free(...[scene, mirror, shafts].filter((target) => target !== null));
      const format = "r11g11b10f";
      scene = gpu.target({ width, height, format }, true);
      mirror = gpu.target({ width: width >> 1, height: height >> 1, format, mips: true }, true);
      bloom.resize(width, height, full);
      shafts = null;
      if (!full) return;
      shafts = gpu.target({ width: width >> 2, height: height >> 2, format });
    },

    setCanal(next) {
      instances = next;
      swarmSteps = -1;
      gl.bindBuffer(gl.ARRAY_BUFFER, farToNear.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, next.data, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, nearToFar.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, next.solid, gl.STATIC_DRAW);
      if (flashTexture) gpu.free(flashTexture);
      if (glowTexture) gpu.free(glowTexture);
      const rows = Math.max(1, Math.ceil(next.flies.length / FLASH_WIDTH));
      flashTexture = gpu.texture({ width: FLASH_WIDTH, height: rows, format: "rgba32f", filter: "nearest" });
      glowTexture = gpu.texture({ width: 4, height: Math.max(1, next.glowRows) * 2, format: "r16f" });
    },

    render(look, swarm, drops, pondSteps) {
      if (!scene || !mirror || !instances || !flashTexture || !glowTexture) return;
      const timed = frames++ % TIMED_EVERY === 0;
      if (timed) watch?.start();
      const eyeZ = look.eye.at[2];
      const first = lowerBound(instances.z, eyeZ - VIEW_FAR_M);
      const all = lowerBound(instances.z, eyeZ - VIEW_NEAR_M) - first;
      // The solid list runs the other way, so it is searched by distance towards -z.
      const firstSolid = lowerBound(instances.solidDepth, VIEW_NEAR_M - eyeZ);
      const solid = lowerBound(instances.solidDepth, VIEW_FAR_M - eyeZ) - firstSolid;
      fillAir(look, swarm);
      uploadSwarm(swarm);
      aimCards(farToNear, first);
      aimCards(nearToFar, firstSolid);
      stepPond(look, drops, pondSteps);

      const pixel = FOV_Y / height;
      const view = viewProjection(look.eye, width / height);
      const mirrorView = viewProjection(look.eye, width / height, true);
      const mirrorAir = drawAir(look, true);
      const sceneAir = drawAir(look, false);

      const upside: View = { matrix: mirrorView, target: mirror, mist: mirrorAir, widen: MIRROR_WIDEN, share: share * SHARE.mirror, touch: look.touch };
      drawView(upside, { all, solid }, () => drawSky(look, true, pixel * 2 * MIRROR_WIDEN));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mirror.id);
      gl.generateMipmap(gl.TEXTURE_2D);

      drawView({ matrix: view, target: scene, mist: sceneAir, widen: 1, share, touch: look.touch }, { all, solid }, () => {
        drawSky(look, false, pixel);
        drawWater(view, mirrorView, sceneAir);
      });
      drawBoat(look, view);

      bloom.render(scene, 0.5, 0.82);
      drawShafts(look, view);
      drawFinish(look);
      if (timed) watch?.stop();
    },

    gpuMs: () => watch?.read() ?? null,

    flame,
    dispose: () => gpu.dispose(),
  };

  function basisOf(eye: Eye): number[] {
    const { right, up, forward } = eyeBasis(eye);
    return [...right, ...up, ...forward];
  }

  function uploadSwarm(swarm: Swarm): void {
    if (!flashTexture || !glowTexture || swarm.steps === swarmSteps) return;
    swarmSteps = swarm.steps;
    const rows = Math.floor(swarm.flash.length / (FLASH_WIDTH * 4));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, flashTexture.id);
    if (rows > 0) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FLASH_WIDTH, rows, gl.RGBA, gl.FLOAT, swarm.flash);
    const rest = swarm.flash.length / 4 - rows * FLASH_WIDTH;
    if (rest > 0) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, rows, rest, 1, gl.RGBA, gl.FLOAT, swarm.flash, rows * FLASH_WIDTH * 4);
    gl.bindTexture(gl.TEXTURE_2D, glowTexture.id);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, Math.floor(swarm.glow.length / 4), gl.RED, gl.FLOAT, swarm.glow);
  }
}

