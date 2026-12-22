// Draws one frame of the moon garden on the GPU. First the solid middles of the plates from near to far with depth,
// so that everything behind a trunk or a crown is skipped; then stones, soil and sky fill what is left; then the soft
// rest from far to near in one sorted buffer, cut only where a flower, a moth or the reader's own lantern stands.

import { ACTORS, BLOOM_STRIDE, lowerBound, STONE_TEXELS, STRIDE, type Garden, type Rgb, type Stones, type Vec3, type View } from "./garden-core";
import { breathe, type Gpu, type Program, type Target, type Texture } from "./gl-core";
import { createBloom } from "./gpu-kit";
import airMap from "./shaders/garden/airmap.frag.glsl?raw";
import bodyFragment from "./shaders/garden/body.frag.glsl?raw";
import bodyVertex from "./shaders/garden/body.vert.glsl?raw";
import cardsFragment from "./shaders/garden/cards.frag.glsl?raw";
import cardsVertex from "./shaders/garden/cards.vert.glsl?raw";
import feelerFragment from "./shaders/garden/feeler.frag.glsl?raw";
import feelerVertex from "./shaders/garden/feeler.vert.glsl?raw";
import finish from "./shaders/garden/finish.frag.glsl?raw";
import flowerFragment from "./shaders/garden/flower.frag.glsl?raw";
import flowerVertex from "./shaders/garden/flower.vert.glsl?raw";
import groundFragment from "./shaders/garden/ground.frag.glsl?raw";
import groundVertex from "./shaders/garden/ground.vert.glsl?raw";
import lampsPart from "./shaders/garden/lamps.glsl?raw";
import mothPart from "./shaders/garden/moth.glsl?raw";
import night from "./shaders/garden/night.glsl?raw";
import noise from "./shaders/garden/noise.frag.glsl?raw";
import rays from "./shaders/garden/rays.frag.glsl?raw";
import sky from "./shaders/garden/sky.frag.glsl?raw";
import sparkFragment from "./shaders/garden/spark.frag.glsl?raw";
import sparkVertex from "./shaders/garden/spark.vert.glsl?raw";
import stoneFragment from "./shaders/garden/stone.frag.glsl?raw";
import stoneVertex from "./shaders/garden/stone.vert.glsl?raw";
import wingFragment from "./shaders/garden/wing.frag.glsl?raw";
import wingVertex from "./shaders/garden/wing.vert.glsl?raw";
import screen from "./shaders/screen.vert.glsl?raw";

/** A lantern as it shines now. */
export interface Light {
  at: Vec3;
  size: number;
  rgb: Rgb;
  /** Turn of its cage, or null without one. */
  cage: number | null;
}

/** A moth as it is drawn: directions are unit vectors, turns of the wings in radians. */
export interface MothPose {
  at: Vec3;
  span: number;
  facing: Vec3;
  up: Vec3;
  fore: number;
  hind: number;
  bend: number;
  sweep: number;
  wave: number;
  alpha: number;
}

/** Everything about a frame that is not geometry. Colours are linear light. */
export interface Look {
  t: number;
  view: View;
  moonDir: Vec3;
  moon: Rgb;
  /** Direction of the sun as the moon sees it, and how bright its disc comes through the air. */
  phase: Vec3;
  disc: number;
  sky: Rgb;
  /** Light low over the horizon. */
  rim: Rgb;
  cloud: number;
  wet: number;
  rain: number;
  stars: number;
  milky: number;
  wind: number;
  air: readonly [even: number, mist: number, height: number, far: number];
  accent: Rgb;
  accentShare: number;
  /** The first one is lit per pixel (the reader's own), then the next; the others corner by corner. */
  lights: readonly Light[];
  /** ACTORS rows of x, y, turn, strength. */
  actors: Float32Array;
  moths: readonly MothPose[];
  /** The moth whose wings stand in a lantern's light, which light, and how much of the garden they darken, 0..1. */
  cast: { moth: number; light: number; depth: number } | null;
  /** The reader's lantern: a card and its glow in the garden's own format. */
  hand: Float32Array | null;
  /** Points of light: x, y, z, radius, r, g, b, 0. */
  sparks: Float32Array;
  sparkCount: number;
  /** Head and tail of a meteor in window heights; all 0 is none. */
  meteor: readonly [number, number, number, number];
  /** Boxes of words that stand on the scene: middle and half size in screen shares, y upwards; size 0 is none. */
  words: Float32Array;
  exposure: number;
  /** How dark the lower edge of the picture is kept, 0..1. */
  floor: number;
}

export interface GardenRenderer {
  resize(width: number, height: number, scale: number, full: boolean): void;
  setGarden(garden: Garden, stones: Stones): void;
  /** Uploads one sheet of plates; cards of sheets that are not here yet are left out. */
  addSheet(index: number, light: ImageBitmap, hue: ImageBitmap): Promise<void>;
  /** The blooms' data has changed. */
  updateBlooms(data: Float32Array): void;
  render(look: Look): void;
  gpuMs(): number | null;
  dispose(): void;
}

const SHEET = 2048;
const HUE = 512;
const MAX_MOTHS = 16;
export const MAX_SPARKS = 420;
const LIGHTS = 8;
const NOISE = 512;
const NIGHT_FLOATS = 4 * 27;
const VIEW_FAR_M = 165;
const VIEW_NEAR_M = 0.32;
/** Cells of a card, a stone near and far, a flower near and far, a wing, a body. */
const CARD = [4, 6] as const;
const TIMED_EVERY = 16;
/** Moths this close behind one another are drawn together: they write depth, so what stands between them stays right. */
const FLOCK_M = 0.9;
const DARKS = 24;

interface Mesh {
  array: WebGLVertexArrayObject;
  count: number;
}

export async function createGardenRenderer(gpu: Gpu, sheets: number, wings: ImageBitmap, moonMap: ImageBitmap): Promise<GardenRenderer> {
  const { gl } = gpu;
  const lit = (part: string) => night + part;
  const lamplit = (part: string) => night + lampsPart + part;
  const winged = (part: string) => night + mothPart + part;
  const [pNoise, pAir, pSky, pCards, pGround, pStone, pFlower, pWing, pBody, pFeeler, pSpark, pRays, pFinish] = await Promise.all([
    gpu.program(screen, noise),
    gpu.program(screen, lit(airMap)),
    gpu.program(screen, lit(sky)),
    gpu.program(lit(cardsVertex), lamplit(cardsFragment)),
    gpu.program(lit(groundVertex), lamplit(groundFragment)),
    gpu.program(lit(stoneVertex), lamplit(stoneFragment)),
    gpu.program(lit(flowerVertex), lamplit(flowerFragment)),
    gpu.program(winged(wingVertex), lamplit(wingFragment)),
    gpu.program(winged(bodyVertex), lamplit(bodyFragment)),
    gpu.program(winged(feelerVertex), lamplit(feelerFragment)),
    gpu.program(lit(sparkVertex), lit(sparkFragment)),
    gpu.program(screen, rays),
    gpu.program(screen, finish),
  ]);

  const nightData = new Float32Array(NIGHT_FLOATS);
  const nightBuffer = gpu.buffer(nightData, gl.DYNAMIC_DRAW);
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, nightBuffer);
  const mothData = new Float32Array(MAX_MOTHS * 16);
  const mothBuffer = gpu.buffer(mothData, gl.DYNAMIC_DRAW);
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, mothBuffer);
  for (const program of [pAir, pSky, pCards, pGround, pStone, pFlower, pWing, pBody, pFeeler, pSpark]) {
    gl.uniformBlockBinding(program.id, gl.getUniformBlockIndex(program.id, "Night"), 0);
  }
  for (const program of [pWing, pBody, pFeeler]) gl.uniformBlockBinding(program.id, gl.getUniformBlockIndex(program.id, "Moths"), 1);

  const blank = gpu.vertexArray();
  gl.bindVertexArray(blank);
  gl.disable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const triangle = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  const noiseTexture = gpu.target({ width: NOISE, height: NOISE, format: "rgba8", mips: true, wrap: "repeat" });
  gpu.draw(noiseTexture, NOISE, NOISE);
  pNoise.use();
  triangle();
  gl.bindTexture(gl.TEXTURE_2D, noiseTexture.id);
  gl.generateMipmap(gl.TEXTURE_2D);
  const sharper = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharper) gl.texParameterf(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);

  /** A picture as it is, with mip levels. */
  const picture = (image: ImageBitmap, y: number, height: number): Texture => {
    const texture = gpu.texture({ width: image.width, height, format: "rgba8", mips: true });
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, image.width, height, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    gl.generateMipmap(gl.TEXTURE_2D);
    return texture;
  };
  gl.activeTexture(gl.TEXTURE0);
  const paint = picture(wings, 0, wings.height / 2);
  const veins = picture(wings, wings.height / 2, wings.height / 2);
  const moonTexture = picture(moonMap, 0, moonMap.height);
  const wingShadow = silhouette(wings);
  wings.close();
  moonMap.close();

  // Sheets are filled as they arrive; four mip levels keep neighbours on a sheet apart.
  const light = gpu.texture({ width: SHEET, height: SHEET, layers: sheets, format: "rgba8", levels: 5 });
  const hue = gpu.texture({ width: HUE, height: HUE, layers: sheets, format: "rgba8", levels: 3 });
  const here = [0, 0, 0, 0];

  const airTexture = gpu.target({ width: 160, height: 90, format: "r11g11b10f" });
  const bloom = await createBloom(gpu, blank);
  const watch = gpu.stopwatch();
  await breathe();

  /** A sheet of `nx` by `ny` cells with corners from 0 to 1 at location 0. */
  const gridMesh = (nx: number, ny: number, corners: boolean): Mesh => {
    const array = gpu.vertexArray();
    gl.bindVertexArray(array);
    if (corners) {
      const at = new Float32Array((nx + 1) * (ny + 1) * 2);
      for (let j = 0, k = 0; j <= ny; j += 1) for (let i = 0; i <= nx; i += 1, k += 2) at.set([i / nx, j / ny], k);
      gpu.buffer(at);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    }
    const index = new Uint16Array(nx * ny * 6);
    for (let j = 0, k = 0; j < ny; j += 1) {
      for (let i = 0; i < nx; i += 1, k += 6) {
        const a = j * (nx + 1) + i;
        const b = a + nx + 1;
        index.set([a, a + 1, b, b, a + 1, b + 1], k);
      }
    }
    gpu.indices(index);
    gl.bindVertexArray(blank);
    return { array, count: index.length };
  };

  /** Cards of one drawing order: the grid of a card with five instanced attributes. */
  const cardList = (usage: GLenum) => {
    const { array, count } = gridMesh(CARD[0], CARD[1], false);
    const buffer = gpu.buffer(new Float32Array(STRIDE), usage);
    gl.bindVertexArray(array);
    for (let i = 0; i < 5; i += 1) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(blank);
    return { array, buffer, indices: count };
  };
  const farToNear = cardList(gl.STATIC_DRAW);
  const nearToFar = cardList(gl.STATIC_DRAW);
  const inHand = cardList(gl.DYNAMIC_DRAW);

  const bloomMesh = (nx: number, ny: number) => {
    const mesh = gridMesh(nx, ny, true);
    gl.bindVertexArray(mesh.array);
    for (let i = 1; i <= 3; i += 1) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(blank);
    return mesh;
  };
  const bloomBuffer = gpu.buffer(new Float32Array(BLOOM_STRIDE), gl.DYNAMIC_DRAW);
  const flowerNear = bloomMesh(50, 18);
  const flowerFar = bloomMesh(20, 9);
  const stoneNear = gridMesh(32, 9, true);
  const stoneFar = gridMesh(12, 5, true);
  const soil = gridMesh(72, 110, true);
  const wing = gridMesh(16, 20, true);
  const body = gridMesh(16, 22, true);
  const sparkArray = gpu.vertexArray();
  const sparkBuffer = gpu.buffer(new Float32Array(MAX_SPARKS * 8), gl.DYNAMIC_DRAW);
  gl.bindVertexArray(sparkArray);
  for (let i = 0; i < 2; i += 1) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, 1);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
  }
  gl.bindVertexArray(blank);

  let garden: Garden | null = null;
  let stones: Stones | null = null;
  let stoneTexture: Texture | null = null;
  let width = 0;
  let height = 0;
  let outWidth = 0;
  let outHeight = 0;
  let full = true;
  let scene: Target | null = null;
  let shafts: Target | null = null;
  let frames = 0;
  let gone = false;
  /** The moths of this frame that can be seen, from far to near, as they lie in the buffer. */
  let flying: MothPose[] = [];

  const fillNight = (look: Look) => {
    const { view, lights } = look;
    const put = (row: number, rgb: Rgb, w: number) => nightData.set([rgb[0], rgb[1], rgb[2], w], row * 4);
    put(0, view.eye, look.t);
    nightData.set(view.lens, 4);
    put(2, look.moonDir, look.wind);
    put(3, look.moon, look.cloud);
    put(4, look.sky, look.wet);
    nightData.set(look.air, 20);
    put(6, look.accent, look.accentShare);
    put(26, look.rim, 0);
    const count = Math.min(LIGHTS, lights.length);
    nightData.set([count, Math.min(2, count), look.rain, look.cast?.depth ?? 0], 28);
    for (let i = 0; i < count; i += 1) {
      put(8 + i, lights[i].at, lights[i].size);
      put(16 + i, lights[i].rgb, lights[i].cage ?? -10);
    }
    const { cast, moths } = look;
    const moth = cast && moths[cast.moth];
    if (!cast || !moth) {
      put(24, [0, 0, 0], -1);
    } else {
      // The wings as they stand in the light: their picture turned with the body and narrowed by the beat.
      const size = (moth.span / 11) * 12.4;
      const turn = Math.atan2(moth.facing[1], moth.facing[0]) - Math.PI / 2;
      const across = size * Math.max(0.3, Math.abs(Math.cos(moth.fore + moth.bend * 0.5)));
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      put(24, [moth.at[0] + s * 0.2 * size, moth.at[1] - c * 0.2 * size, moth.at[2]], cast.light);
      nightData.set([c / across, s / across, s / size, -c / size], 100);
    }
    gl.bindBuffer(gl.UNIFORM_BUFFER, nightBuffer);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, nightData);
    flying = moths.filter((m) => m.alpha > 0.01 && m.at[2] < view.eye[2] - 0.25).sort((a, b) => a.at[2] - b.at[2]);
    if (flying.length === 0) return;
    flying.forEach((m, i) => {
      mothData.set([...m.at, m.span], i * 4);
      mothData.set([...m.facing, m.fore], (MAX_MOTHS + i) * 4);
      mothData.set([...m.up, m.hind], (2 * MAX_MOTHS + i) * 4);
      mothData.set([m.bend, m.sweep, m.wave, m.alpha], (3 * MAX_MOTHS + i) * 4);
    });
    gl.bindBuffer(gl.UNIFORM_BUFFER, mothBuffer);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, mothData);
  };

  const screenSize = (program: Program) => gl.uniform2f(program.at("uScreen"), 1 / width, 1 / height);

  const useCards = (look: Look, cores: boolean) => {
    pCards.use();
    gpu.bind(pCards, { uLight: light, uHue: hue, uNoise: noiseTexture, uAirMap: airTexture, uWings: wingShadow });
    screenSize(pCards);
    gl.uniform4fv(pCards.at("uActor"), look.actors.subarray(0, ACTORS * 4));
    gl.uniform4fv(pCards.at("uSheets"), here);
    gl.uniform1f(pCards.at("uCores"), cores ? 1 : 0);
  };
  /** Draws `count` cards from entry `first` on; WebGL2 has no base instance, so the attributes point at it. */
  const drawCards = (list: typeof farToNear, first: number, count: number) => {
    if (count <= 0) return;
    gl.bindVertexArray(list.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer);
    for (let i = 0; i < 5; i += 1) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, (first * STRIDE + i * 4) * 4);
    gl.drawElementsInstanced(gl.TRIANGLES, list.indices, gl.UNSIGNED_SHORT, 0, count);
  };
  const drawBlooms = (mesh: Mesh, first: number, count: number) => {
    pFlower.use();
    gpu.bind(pFlower, { uNoise: noiseTexture, uAirMap: airTexture, uWings: wingShadow });
    screenSize(pFlower);
    gl.bindVertexArray(mesh.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, bloomBuffer);
    for (let i = 0; i < 3; i += 1) gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, BLOOM_STRIDE * 4, (first * BLOOM_STRIDE + i * 4) * 4);
    gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, count);
  };

  const drawStones = (look: Look) => {
    if (!stones || !stoneTexture) return;
    pStone.use();
    gpu.bind(pStone, { uShape: stoneTexture, uNoise: noiseTexture, uAirMap: airTexture, uWings: wingShadow });
    screenSize(pStone);
    const eye = -look.view.eye[2];
    const at = [0.2, 9, 58].map((d) => lowerBound((stones as Stones).depth, eye + d));
    for (const [mesh, first, count] of [
      [stoneNear, at[0], at[1] - at[0]],
      [stoneFar, at[1], at[2] - at[1]],
    ] as const) {
      if (count <= 0) continue;
      gl.uniform1i(pStone.at("uFirst"), first);
      gl.bindVertexArray(mesh.array);
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, count);
    }
  };

  const drawSoil = (look: Look) => {
    if (!garden) return;
    pGround.use();
    gpu.bind(pGround, { uNoise: noiseTexture, uAirMap: airTexture, uWings: wingShadow });
    screenSize(pGround);
    gl.uniform1f(pGround.at("uReach"), 300);
    const near = garden.darks.filter(({ z }) => z < look.view.eye[2] + 0.5 && z > look.view.eye[2] - 16).slice(-DARKS);
    gl.uniform1i(pGround.at("uDarks"), near.length);
    if (near.length > 0) gl.uniform4fv(pGround.at("uDark"), near.flatMap(({ x, z, reach }) => [x, z, reach, 0.7]));
    gl.bindVertexArray(soil.array);
    gl.drawElements(gl.TRIANGLES, soil.count, gl.UNSIGNED_SHORT, 0);
  };

  const drawSky = (look: Look) => {
    pSky.use();
    gpu.bind(pSky, { uNoise: noiseTexture, uMoonMap: moonTexture });
    const { moon } = look.view;
    gl.uniform4f(pSky.at("uDisc"), moon.x, moon.y, moon.r, 0.78 * moon.veil * look.disc);
    gl.uniform3fv(pSky.at("uPhase"), look.phase);
    gl.uniform4f(pSky.at("uStarry"), look.stars, look.milky, 0.35, 1 / height);
    gl.uniform4fv(pSky.at("uMeteor"), look.meteor);
    gl.bindVertexArray(blank);
    triangle();
  };

  const drawMoths = (first: number, count: number) => {
    gl.depthMask(true);
    pWing.use();
    gpu.bind(pWing, { uWingPaint: paint, uWingVein: veins, uNoise: noiseTexture, uWings: wingShadow });
    gl.uniform1i(pWing.at("uFirst"), first);
    gl.bindVertexArray(wing.array);
    gl.drawElementsInstanced(gl.TRIANGLES, wing.count, gl.UNSIGNED_SHORT, 0, 4 * count);
    pBody.use();
    gpu.bind(pBody, { uNoise: noiseTexture, uWings: wingShadow });
    const shells = full ? 9 : 5;
    gl.uniform1i(pBody.at("uFirst"), first);
    gl.uniform1i(pBody.at("uShells"), shells);
    gl.bindVertexArray(body.array);
    gl.drawElementsInstanced(gl.TRIANGLES, body.count, gl.UNSIGNED_SHORT, 0, shells * count);
    gl.depthMask(false);
    pFeeler.use();
    gpu.bind(pFeeler, { uWingPaint: paint, uNoise: noiseTexture, uWings: wingShadow });
    gl.uniform1i(pFeeler.at("uFirst"), first);
    gl.bindVertexArray(blank);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 2 * count);
  };

  const drawScene = (look: Look, target: Target) => {
    if (!garden) return;
    const eyeZ = look.view.eye[2];
    gpu.draw(airTexture, airTexture.width, airTexture.height);
    pAir.use();
    gpu.bind(pAir, { uNoise: noiseTexture });
    gl.bindVertexArray(blank);
    triangle();

    gpu.draw(target, target.width, target.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.depthFunc(gl.LESS);
    const firstSolid = lowerBound(garden.solidDepth, VIEW_NEAR_M - eyeZ);
    useCards(look, true);
    // Alpha holds how much of the open sky is seen, for the rays of the moon.
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ZERO, gl.ZERO, gl.ZERO);
    drawCards(nearToFar, firstSolid, lowerBound(garden.solidDepth, VIEW_FAR_M - eyeZ) - firstSolid);
    gl.disable(gl.BLEND);
    drawStones(look);
    drawSoil(look);
    gl.depthMask(false);
    gl.depthFunc(gl.LEQUAL);
    drawSky(look);

    gl.depthFunc(gl.LESS);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    const first = lowerBound(garden.z, eyeZ - VIEW_FAR_M);
    const last = lowerBound(garden.z, eyeZ - VIEW_NEAR_M);
    // What stands between the cards, from far to near.
    const stops: { z: number; draw(): void }[] = [];
    for (const { z, first: from, count } of garden.bloomRuns) {
      if (z < eyeZ - VIEW_NEAR_M && z > eyeZ - 22) {
        stops.push({
          z,
          draw() {
            gl.depthMask(true);
            drawBlooms(eyeZ - z < 8 ? flowerNear : flowerFar, from, count);
            gl.depthMask(false);
          },
        });
      }
    }
    for (let i = 0; i < flying.length; ) {
      const [from, { at }] = [i, flying[i]];
      while (i < flying.length && flying[i].at[2] - at[2] < FLOCK_M) i += 1;
      const count = i - from;
      stops.push({ z: at[2], draw: () => drawMoths(from, count) });
    }
    const { hand } = look;
    if (hand) {
      gl.bindBuffer(gl.ARRAY_BUFFER, inHand.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, hand, gl.DYNAMIC_DRAW);
      stops.push({
        z: hand[2],
        draw() {
          useCards(look, false);
          drawCards(inHand, 0, hand.length / STRIDE);
        },
      });
    }
    stops.sort((a, b) => a.z - b.z);
    let from = first;
    useCards(look, false);
    let mine = true;
    for (const stop of stops) {
      const to = Math.min(last, lowerBound(garden.z, stop.z));
      if (to > from) {
        if (!mine) useCards(look, false);
        mine = true;
        drawCards(farToNear, from, to - from);
        from = to;
      }
      stop.draw();
      mine = false;
    }
    if (last > from) {
      if (!mine) useCards(look, false);
      drawCards(farToNear, from, last - from);
    }

    if (look.sparkCount > 0) {
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
      pSpark.use();
      gpu.bind(pSpark, { uNoise: noiseTexture });
      gl.uniform2f(pSpark.at("uPixel"), 1 / height, width / height);
      gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, look.sparks, 0, look.sparkCount * 8);
      gl.bindVertexArray(sparkArray);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, look.sparkCount);
    }
    gl.bindVertexArray(blank);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };

  return {
    resize(nextWidth, nextHeight, scale, isFull) {
      full = isFull;
      outWidth = nextWidth;
      outHeight = nextHeight;
      width = Math.max(2, Math.round(nextWidth * scale));
      height = Math.max(2, Math.round(nextHeight * scale));
      gpu.free(...[scene, shafts].filter((target) => target !== null));
      scene = gpu.target({ width, height, format: "rgba16f" }, true);
      shafts = full ? gpu.target({ width: width >> 2, height: height >> 2, format: "r11g11b10f" }) : null;
      bloom.resize(width, height, full);
    },

    setGarden(next, laid) {
      garden = next;
      stones = laid;
      gl.bindBuffer(gl.ARRAY_BUFFER, farToNear.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, next.cards, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, nearToFar.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, next.solid, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bloomBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, next.bloomData, gl.DYNAMIC_DRAW);
      if (stoneTexture) gpu.free(stoneTexture);
      stoneTexture = gpu.texture({ width: STONE_TEXELS, height: laid.count, format: "rgba32f", filter: "nearest" });
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, stoneTexture.id);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, STONE_TEXELS, laid.count, gl.RGBA, gl.FLOAT, laid.data);
    },

    async addSheet(index, lightImage, hueImage) {
      gl.activeTexture(gl.TEXTURE0);
      // In strips, so that no single upload holds the page up.
      const strips = 4;
      const rows = SHEET / strips;
      for (let i = 0; i < strips; i += 1) {
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, light.id);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, i * rows);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, i * rows, index, SHEET, rows, 1, gl.RGBA, gl.UNSIGNED_BYTE, lightImage);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
        await breathe();
        // The scene may have ended meanwhile.
        if (gone) break;
      }
      if (gone) {
        lightImage.close();
        hueImage.close();
        return;
      }
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, hue.id);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, index, HUE, HUE, 1, gl.RGBA, gl.UNSIGNED_BYTE, hueImage);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, light.id);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      lightImage.close();
      hueImage.close();
      here[index] = 1;
    },

    updateBlooms(data) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bloomBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    },

    render(look) {
      if (!scene || !garden) return;
      const timed = frames++ % TIMED_EVERY === 0;
      if (timed) watch?.start();
      fillNight(look);
      drawScene(look, scene);
      bloom.render(scene, 0.34, 0.85);
      const { moon } = look.view;
      if (shafts) {
        pRays.use();
        gpu.bind(pRays, { uScene: scene });
        gl.uniform3f(pRays.at("uFrom"), (moon.x * outHeight) / outWidth, 1 - moon.y, outWidth / outHeight);
        gpu.draw(shafts, shafts.width, shafts.height);
        gl.bindVertexArray(blank);
        triangle();
      }
      pFinish.use();
      gpu.bind(pFinish, { uScene: scene, uBloom: bloom.levels[0] ?? scene, uRays: shafts ?? scene });
      gl.uniform4f(pFinish.at("uGrade"), look.exposure, bloom.levels.length > 0 ? 0.22 : 0, shafts ? 0.1 : 0, look.t % 97);
      gl.uniform3f(pFinish.at("uRayTone"), look.moon[0] * 0.8, look.moon[1] * 0.9, look.moon[2]);
      gl.uniform4fv(pFinish.at("uWords"), look.words);
      gl.uniform3f(pFinish.at("uFrame"), outWidth / outHeight, look.rain, look.floor);
      gl.uniform2f(pFinish.at("uEdges"), full ? 1 / width : 0, 1 / height);
      gpu.draw(null, outWidth, outHeight);
      gl.bindVertexArray(blank);
      triangle();
      if (timed) watch?.stop();
    },

    gpuMs: () => watch?.read() ?? null,
    dispose() {
      gone = true;
      gpu.dispose();
    },
  };

  /** A whole moth as its wings block the light, small and soft. */
  function silhouette(image: ImageBitmap): Texture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const texture = gpu.texture({ width: size, height: size, format: "rgba8", mips: true });
    const g = canvas.getContext("2d");
    if (g) {
      const k = size / 12.4;
      const fore = image.width * 0.6901;
      for (const side of [-1, 1]) {
        g.setTransform(side, 0, 0, 1, size / 2, size * 0.3);
        g.drawImage(image, fore, 0, image.width - fore, image.height / 2, 0.16 * k, -0.2 * k, 3.863 * k, 8.6 * k);
        g.drawImage(image, 0, 0, fore, image.height * 0.293, 0.16 * k, -2.42 * k, 5.7 * k, 3.34 * k);
      }
      g.fillRect(-0.4 * k, -1.4 * k, 0.8 * k, 3.4 * k);
      // Coverage goes to red: white wings on black.
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#fff";
      g.fillRect(0, 0, size, size);
      g.globalCompositeOperation = "destination-over";
      g.fillStyle = "#000";
      g.fillRect(0, 0, size, size);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture.id);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    canvas.width = 0;
    return texture;
  }
}
