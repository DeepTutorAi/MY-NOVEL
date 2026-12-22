// Draws the ride down the glass city: towers of real geometry behind the lift's misted pane, Blender plates
// relit by the hour, the plain of clouds, water that holds the city upside down. The voyage says what the
// moment looks like (TowerLook); nothing here knows the page.

import { createBloom, createInstances, createSmoothTarget, type Instances, type SmoothTarget } from "./gpu-kit";
import { breathe, type Gpu, type Program, type Target, type Texture } from "./gl-core";
import copyF from "./shaders/copy.frag.glsl?raw";
import noiseF from "./shaders/noise.frag.glsl?raw";
import screenV from "./shaders/screen.vert.glsl?raw";
import airS from "./shaders/tower/air.glsl?raw";
import cityF from "./shaders/tower/city.frag.glsl?raw";
import cityV from "./shaders/tower/city.vert.glsl?raw";
import cloudF from "./shaders/tower/cloud.frag.glsl?raw";
import cloudV from "./shaders/tower/cloud.vert.glsl?raw";
import discF from "./shaders/tower/disc.frag.glsl?raw";
import dropF from "./shaders/tower/drop.frag.glsl?raw";
import dropV from "./shaders/tower/drop.vert.glsl?raw";
import finishS from "./shaders/tower/finish.glsl?raw";
import groundF from "./shaders/tower/ground.frag.glsl?raw";
import levelF from "./shaders/tower/level.frag.glsl?raw";
import liftF from "./shaders/tower/lift.frag.glsl?raw";
import liftV from "./shaders/tower/lift.vert.glsl?raw";
import lineF from "./shaders/tower/line.frag.glsl?raw";
import lineV from "./shaders/tower/line.vert.glsl?raw";
import maskF from "./shaders/tower/mask.frag.glsl?raw";
import maskV from "./shaders/tower/mask.vert.glsl?raw";
import paneF from "./shaders/tower/pane.frag.glsl?raw";
import plainS from "./shaders/tower/plain.glsl?raw";
import plainF from "./shaders/tower/plain.frag.glsl?raw";
import plateF from "./shaders/tower/plate.frag.glsl?raw";
import plateV from "./shaders/tower/plate.vert.glsl?raw";
import quartF from "./shaders/tower/quart.frag.glsl?raw";
import skyS from "./shaders/tower/sky.glsl?raw";
import skyF from "./shaders/tower/sky.frag.glsl?raw";
import sparkF from "./shaders/tower/spark.frag.glsl?raw";
import sparkV from "./shaders/tower/spark.vert.glsl?raw";
import tableF from "./shaders/tower/table.frag.glsl?raw";
import vaneF from "./shaders/tower/vane.frag.glsl?raw";
import vaneV from "./shaders/tower/vane.vert.glsl?raw";
import wipeF from "./shaders/tower/wipe.frag.glsl?raw";
import wipeV from "./shaders/tower/wipe.vert.glsl?raw";
import { beacons, BRIDGE_Z, meshCity, planCity, SCREENS, shadeLine, towerTable, VERTEX_BYTES, type CityMesh, type Tower } from "./tower-city";
import { dayAt, sunDir, type Day, type Rgb } from "./tower-day";
import { drawFigures, ETCH_H, ETCH_W, FIGURE_COLUMNS, FIGURE_ROWS, FIGURES, windowFigures } from "./tower-figures";
import { breathPicture, type Pane } from "./tower-mist";
import { loadPicture, type PlateName, type PlateSet } from "./tower-plates";
import { LINES_MAX, PANELS_MAX, VANE_FLOATS, VANES_MAX } from "./tower-renderer-spec";

const PARTS: Record<string, string> = { "//AIR": airS, "//SKY": skyS, "//PLAIN": plainS, "//FINISH": finishS };
const join = (source: string) => source.replace(/^\/\/(AIR|SKY|PLAIN|FINISH)$/gm, (mark) => PARTS[mark]);

/** Focal length of the picture in css pixels, so that the page's strips frame the same view in every window. */
export const FOCAL_CSS = 1328;
/** How far from the window's middle the two towers that draw stand, in css pixels. */
const SCREEN_CSS = (Math.abs(SCREENS[0].x) / SCREENS[0].z) * FOCAL_CSS;
const NEAR_M = 1;
/** Underside and top of the cloud deck. */
export const DECK = [830, 935] as const;
/** Height over the deck from which the picture of the cloud plain was taken. */
const PLAIN_OVER_M = 200;
/** The water in front of the quay. */
export const POOL = [5, 232] as const;
const SKY_SIZE = 512;
const NOISE_SIZE = 512;
/** Stops of the sun for which the towers' shadows are worked out. */
const SHADES = 33;
/** Below this height the water shows; above the second one its picture is given back. */
const WATER_FROM_M = 105;
const WATER_GONE_M = 170;
const AIR_BYTES = 17 * 16;

export interface TowerLook {
  t: number;
  ride: number;
  day: Day;
  /** Horizon in css pixels from the window's top. */
  horizon: number;
  rain: number;
  lightning: number;
  /** The orbital ring's centre and radii in the picture plane, its light, and where the Earth's shadow begins. */
  ring: readonly number[];
  ringLit: readonly number[];
  fall: readonly number[];
  signal: number;
  /** The story drawn by the windows: which figure, how far lit, its lowest storey, its colour, the height of its middle on the window in css pixels. */
  figure: { index: number; amount: number; base: number; rgb: Rgb; at: number };
  /** A glint over the facades: css pixels from the window's top left, age in s, strength. */
  glint: readonly [number, number, number, number];
  /** How brightly the two building sites burn, and how far up the light has climbed (0 to 1). */
  sites: readonly [number, number, number, number];
  /** Place of the capsule under the bridge, -1 to 1. */
  capsule: number;
  /** The garden lamps on the bridge, over their usual light. */
  flare: number;
  /** Low clouds lie over the city. */
  lowClouds: number;
  vanes: Float32Array;
  vaneCount: number;
  lines: Float32Array;
  lineCount: number;
  /** Touches on the water: x and z in metres, age, strength. */
  rings: Float32Array;
  car: readonly [number, number, number, number];
  travel: number;
  panels: Float32Array;
  panelCount: number;
  words: Float32Array;
  caps: Float32Array;
  shadow: Float32Array;
  pane: Pane;
}

export interface TowerRenderer {
  resize(width: number, height: number, css: { w: number; h: number; gutter: number }, scale: number, full: boolean): void;
  render(look: TowerLook, dt: number): void;
  /** Brings the plates in behind the first pictures; resolves when all are there. */
  furnish(set: PlateSet, base: string, signal: AbortSignal): Promise<void>;
  gpuMs(): number | null;
  dispose(): void;
}

interface Piece {
  shares: Texture;
  own: Texture | null;
  w: number;
  h: number;
  below: number;
  /** Seconds since it came in. */
  since: number;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** How deep in the cloud deck the lift hangs: the view closes a little above it and is open again just below. */
const within = (eye: number) => clamp01((eye - DECK[0] + 4) / 34) * clamp01((DECK[1] + 14 - eye) / 40);
const inPicture = (px: number, z: number) => ((px - 960) / 1660) * z;
const VIOLET: Rgb = [0.254, 0.168, 1];
const ICE: Rgb = [0.159, 0.527, 1];

interface Cloud {
  n: PlateName;
  x: number;
  y: number;
  z: number;
  w: number;
  turned: number;
  strength: number;
  /** Metres after which most of it has melted into the air. */
  melt: number;
  foot: number;
}
const cloud = (n: PlateName, px: number, z: number, w: number, y: number, turned = 0, strength = 1, melt = 5200, foot = 0.3): Cloud => ({ n, x: inPicture(px, z), y, z, w, turned, strength, melt, foot });
/** Few large towers of cloud at the sides, veils across, and the middle left quiet. Far ones first. */
const CLOUDS: readonly Cloud[] = [
  cloud("tall-a", 660, 8200, 1000, 800, 1, 0.9, 6500),
  cloud("tall-b", 1350, 7200, 940, 800, 1, 0.9, 6500),
  cloud("tall-a", 1712, 3600, 1120, 790, 0, 1, 7000),
  cloud("tall-b", 138, 3300, 800, 790, 0, 1, 7000),
  cloud("veil", 940, 2700, 4300, 895, 0, 0.42, 4200, 0.02),
  cloud("roll-b", -170, 1750, 1150, 846, 0, 0.95),
  cloud("roll-a", 2120, 1500, 1100, 850, 1, 0.95),
  cloud("veil", 1160, 1350, 2500, 842, 1, 0.3, 4200, 0.02),
  cloud("roll-a", 60, 620, 720, 838, 0, 0.9),
  cloud("roll-b", 1880, 540, 700, 832, 1, 0.9),
];
/** Weather "cloud-sea": banks that lie between the roofs. */
const LOW_CLOUDS: readonly Cloud[] = [
  cloud("roll-a", 420, 3100, 2300, 92, 1, 0.8), cloud("roll-b", 1500, 2700, 2100, 84, 0, 0.8), cloud("roll-a", 1050, 2100, 1500, 62, 0, 0.7),
  cloud("roll-b", 260, 1500, 1200, 70, 1, 0.75), cloud("roll-a", 1700, 1350, 1100, 66, 0, 0.75), cloud("veil", 960, 1000, 2100, 58, 0, 0.5, 5200, 0.02),
];

interface Prop {
  n: PlateName;
  x: number;
  y: number;
  z: number;
  scale: number;
  turned: boolean;
  /** Strength of its own lamps. */
  own: number;
  site: -1 | 0 | 1;
}
const prop = (n: PlateName, x: number, y: number, z: number, scale: number, own = 1, turned = false, site: Prop["site"] = -1): Prop => ({ n, x, y, z, scale, own, turned, site });
/** How much of its own green foliage keeps under warm lamps. */
const GREEN: Partial<Record<PlateName, number>> = { bridge: 1, glasshouse: 0.6, "tree-a": 0.12, "tree-b": 0.12 };
const BRIDGE_SCALE = 0.83;
const BRIDGE_FOOT_M = 399.6;
const PROPS: readonly Prop[] = [
  prop("hizumi", inPicture(612, 760), 330, 760, 1.04, 0.5, false, 0),
  prop("ruin", inPicture(1310, 760), 330, 760, 1.05, 0.5, false, 1),
  ...[-1, 1]
    .flatMap((side) =>
      Array.from({ length: 14 }, (_, i) => prop((i + (side > 0 ? 1 : 0)) % 2 ? "tree-b" : "tree-a", side * (47 + i * 12.5 + (i % 3) * 4 + (side > 0 ? 3 : 0)), 1, 290 - (i % 4) * 13, 1.12 + ((i * 7) % 5) * 0.12, 2.2, i % 3 === 1)),
    )
    .sort((a, b) => b.z - a.z),
  prop("glasshouse", 0, 1.2, 262, 1, 1.9),
];
/** The deck of the bridge sags a little: metres above its ends' level, in the plate's own scale. */
const deckAt = (x: number) => 5 - 3 * (1 - (x / 116) ** 2);

/** Resolves once the graphics process has done all it was asked so far. Any question put to it earlier would stop the page while it still builds its programs. */
async function settled(gl: WebGL2RenderingContext, signal: AbortSignal): Promise<void> {
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  while (sync && !signal.aborted && !gl.isContextLost() && gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) await new Promise((resolve) => setTimeout(resolve, 8));
  gl.deleteSync(sync);
}

export async function createTowerRenderer(gpu: Gpu, signal: AbortSignal): Promise<TowerRenderer> {
  const { gl } = gpu;
  const blank = gpu.vertexArray();
  const program = (vertex: string, fragment: string) => gpu.program(join(vertex), join(fragment));
  // The browser compiles them side by side while the city is being built.
  const blooming = createBloom(gpu, blank);
  const compiled = Promise.all([
    program(screenV, tableF), program(screenV, skyF), program(cityV, cityF), program(screenV, groundF), program(screenV, plainF), program(cloudV, cloudF),
    program(plateV, plateF), program(sparkV, sparkF), program(vaneV, vaneF), program(lineV, lineF), program(maskV, maskF), program(screenV, copyF),
    program(screenV, quartF), program(screenV, discF), program(screenV, paneF), program(dropV, dropF), program(liftV, liftF), program(wipeV, wipeF),
    program(screenV, levelF), program(screenV, noiseF),
  ]);
  for (const work of [blooming, compiled]) work.catch(() => {}); // reported below, once the city is done

  /* ---------------------------------------------------------------- the city */

  const towers: Tower[] = planCity();
  await breathe();
  const making = meshCity(towers);
  let step = making.next();
  while (!step.done) {
    await breathe();
    step = making.next();
  }
  const mesh: CityMesh = step.value;
  const table = gpu.texture({ width: towers.length, height: 1, format: "rgba16f", filter: "nearest" });
  gl.bindTexture(gl.TEXTURE_2D, table.id);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, towers.length, 1, gl.RGBA, gl.FLOAT, towerTable(towers));
  const shades = gpu.texture({ width: towers.length, height: SHADES, format: "r16f", filter: "nearest" });
  const row = new Float32Array(towers.length);
  for (let i = 0; i < SHADES; i += 1) {
    shadeLine(towers, sunDir(dayAt(i / (SHADES - 1))), row);
    gl.bindTexture(gl.TEXTURE_2D, shades.id);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i, towers.length, 1, gl.RED, gl.FLOAT, row);
    if (i % 5 === 4) await breathe();
  }
  const city = gpu.vertexArray();
  gl.bindVertexArray(city);
  gpu.buffer(new Uint8Array(mesh.vertices));
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, VERTEX_BYTES, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, false, VERTEX_BYTES, 16);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.BYTE, true, VERTEX_BYTES, 20);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribIPointer(3, 1, gl.UNSIGNED_SHORT, VERTEX_BYTES, 24);
  // Goes with the context; the layer in gl-core only takes 16-bit indices.
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  gl.bindVertexArray(blank);
  await breathe();

  /* ---------------------------------------------------------------- pictures made once */

  const etched = gpu.texture({ width: ETCH_W, height: ETCH_H, layers: FIGURES, format: "rgba8", mips: true });
  let layer = 0;
  for (const picture of drawFigures()) {
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, etched.id);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, ETCH_W, ETCH_H, 1, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    layer += 1;
    await breathe();
  }
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, etched.id);
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  const drawn = gpu.texture({ width: FIGURE_COLUMNS, height: FIGURE_ROWS, layers: FIGURES, format: "rgba8", filter: "nearest" });
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, drawn.id);
  gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, FIGURE_COLUMNS, FIGURE_ROWS, FIGURES, gl.RGBA, gl.UNSIGNED_BYTE, windowFigures());
  await breathe();

  const [pTable, pSky, pCity, pGround, pPlain, pCloud, pPlate, pSpark, pVane, pLine, pMask, pCopy, pQuart, pDisc, pPane, pDrop, pLift, pWipe, pLevel, pNoise] = await compiled;
  if (signal.aborted) throw new Error("The scene was closed while it was being built.");
  const noise = gpu.target({ width: NOISE_SIZE, height: NOISE_SIZE, format: "rgba8", mips: true, wrap: "repeat" });
  const skyMap = gpu.target({ width: SKY_SIZE, height: SKY_SIZE, format: "r11g11b10f" });
  const bloom = await blooming;

  /* ---------------------------------------------------------------- the hour, on the GPU */

  const makeAir = () => {
    const buffer = gpu.buffer(new Float32Array(AIR_BYTES / 4), gl.DYNAMIC_DRAW);
    return buffer;
  };
  /** One for the scene's own size, one for the canvas it ends up on. */
  const airScene = makeAir();
  const airCanvas = makeAir();
  for (const p of [pTable, pSky, pCity, pGround, pPlain, pCloud, pPlate, pSpark, pVane, pLine, pMask, pPane, pDrop, pLift]) {
    const block = gl.getUniformBlockIndex(p.id, "Air");
    if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(p.id, block, 0);
  }
  const air = new Float32Array(AIR_BYTES / 4);

  /* ---------------------------------------------------------------- targets */

  let width = 1;
  let height = 1;
  let canvasW = 1;
  let canvasH = 1;
  let css = { w: 1, h: 1, gutter: 1 };
  let rich = true;
  let scene: SmoothTarget | null = null;
  let water: { target: SmoothTarget; share: number } | null = null;
  let half: Target | null = null;
  let quart: Target | null = null;
  let disc: Target | null = null;
  let soft: Target | null = null;
  let mist: Target | null = null;
  let breath: Texture | null = null;
  let skyKey = "";

  const giveBack = (...items: (Texture | Target | null)[]) => gpu.free(...items.filter((item): item is Texture | Target => item !== null));

  const pieces = new Map<PlateName, Piece>();
  const vanes = createInstances(gpu, blank, VANE_FLOATS, VANES_MAX);
  const lines = createInstances(gpu, blank, 8, LINES_MAX);
  const panels = createInstances(gpu, blank, 4, PANELS_MAX);
  const drops = createInstances(gpu, blank, 4, 460);
  const wipes = createInstances(gpu, blank, 8, 160);
  const lampRows: number[] = [];
  for (let x = -260; x <= 260; x += 13) lampRows.push(x, 3.4, 236, 0.35, 1, 0.66, 0.34, 5);
  // The glow of the glasshouse on the night air.
  lampRows.push(0, 10, 340, 34, 1, 0.56, 0.24, 0.15, -70, 4, 340, 40, 1, 0.55, 0.24, 0.05, 70, 4, 340, 40, 1, 0.55, 0.24, 0.05);
  for (const [x, y, z] of beacons(towers)) lampRows.push(x, y, z, 0.9, 1, 0.35, 0.22, 3);
  const lamps: Instances = createInstances(gpu, blank, 8, new Float32Array(lampRows));
  const lampCount = lampRows.length / 8;

  const full = (p: Program, sources: Record<string, Texture>, target: Target | null, w: number, h: number) => {
    p.use();
    gpu.bind(p, sources);
    gpu.draw(target, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const plain2d = () => {
    gl.bindVertexArray(blank);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
  };
  const over = () => {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };

  plain2d();
  full(pNoise, {}, noise, NOISE_SIZE, NOISE_SIZE);
  gl.bindTexture(gl.TEXTURE_2D, noise.id);
  gl.generateMipmap(gl.TEXTURE_2D);
  const nothing = gpu.texture({ width: 1, height: 1, format: "rgba8" });
  await settled(gl, signal);

  /* ---------------------------------------------------------------- one moment */

  /** Writes the Air block (shaders/tower/air.glsl): colours as in Day, and in the fourth place of each what the lines below say. */
  const fillAir = (look: TowerLook) => {
    const { day } = look;
    const sun = sunDir(day);
    const under = clamp01((DECK[0] - day.eye) / 60) * clamp01((day.eye - 500) / 190);
    const px = width / css.w;
    const v4 = (at: number, c: readonly number[], w: number) => {
      air[at * 4] = c[0];
      air[at * 4 + 1] = c[1];
      air[at * 4 + 2] = c[2];
      air[at * 4 + 3] = w;
    };
    // uSun: towards the sun; seconds. uSunCol: height of the eye.
    v4(0, sun, look.t);
    v4(1, day.sun, day.eye);
    // uZenith: row of the table of shadows. uMiddle: how deep the eye is inside the cloud deck. uHorizon: rain.
    v4(2, day.zenith, look.ride * (SHADES - 1));
    v4(3, day.middle, within(day.eye));
    v4(4, day.horizon, look.rain);
    // uLow: how far the eye is under the clouds' ceiling. uHigh: nothing. uGlow: how wide the halo spreads.
    v4(5, day.low, under);
    v4(6, day.high, 0);
    v4(7, day.glow, day.spread);
    // uHaze and uHazeSun: underside and top of the deck. uDome: lightning.
    v4(8, day.haze, DECK[0]);
    v4(9, day.hazeSun, DECK[1]);
    v4(10, day.dome, look.lightning);
    // uFog, uNight, uPlay: the four numbers of each, in the order of Day.
    v4(11, day.fog, day.fog[3]);
    v4(12, day.night, day.night[3]);
    v4(13, day.play, day.play[3]);
    // uProj: focal lengths and shift of the horizon in ndc, nearest distance. uView: the inverse lengths, size of a
    // pixel at distance 1, height over the deck against the one its picture was taken from.
    const [fx, fy] = [(2 * FOCAL_CSS) / css.w, (2 * FOCAL_CSS) / css.h];
    v4(14, [fx, fy, 1 - (2 * look.horizon) / css.h], NEAR_M);
    v4(15, [1 / fx, 1 / fy, 1 / (FOCAL_CSS * px)], Math.max(0.8, (day.eye - DECK[1]) / PLAIN_OVER_M));
    // uFrame: size in pixels, pixels to a css pixel, horizon from the bottom.
    v4(16, [width, height, px], 1 - look.horizon / css.h);
    gl.bindBuffer(gl.UNIFORM_BUFFER, airScene);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, air);
    v4(16, [canvasW, canvasH, canvasW / css.w], 1 - look.horizon / css.h);
    gl.bindBuffer(gl.UNIFORM_BUFFER, airCanvas);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, air);
  };

  const share = (piece: Piece | undefined) => (piece ? Math.min(1, piece.since / 0.7) : 0);
  const plainHere = (look: TowerLook) => share(pieces.get("plain")) * Math.min(1, Math.max(0, (look.day.eye - DECK[1] + 6) / 40));

  const paintCity = (look: TowerLook, mirrored: boolean) => {
    pCity.use();
    gpu.bind(pCity, { uTowers: table, uShades: shades, uSky: skyMap, uNoise: noise, uDrawn: drawn, uPlain: pieces.get("plain")?.shares ?? nothing });
    const { figure, glint } = look;
    gl.uniform1f(pCity.at("uMirror"), mirrored ? -1 : 1);
    gl.uniform1f(pCity.at("uPlainHere"), mirrored ? 0 : plainHere(look));
    gl.uniform1f(pCity.at("uLively"), rich && !mirrored ? 1 : 0);
    gl.uniform3f(pCity.at("uFigure"), figure.index, figure.amount, figure.base);
    gl.uniform3f(pCity.at("uFigureCol"), figure.rgb[0], figure.rgb[1], figure.rgb[2]);
    const px = width / css.w;
    gl.uniform4f(pCity.at("uGlint"), glint[0] * px, height - glint[1] * px, glint[2], mirrored ? 0 : glint[3]);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(city);
    gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(blank);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
  };

  const paintSky = (look: TowerLook, mirrored: boolean) => {
    pSky.use();
    gpu.bind(pSky, { uSky: skyMap, uNoise: noise });
    gl.uniform1f(pSky.at("uFlip"), mirrored ? 1 : 0);
    gl.uniform4f(pSky.at("uRing"), look.ring[0], look.ring[1], look.ring[2], look.ring[3]);
    gl.uniform4f(pSky.at("uRingLit"), look.ringLit[0], look.ringLit[1], look.ringLit[2], look.ringLit[3]);
    gl.uniform4f(pSky.at("uFall"), look.fall[0], look.fall[1], look.fall[2], look.fall[3]);
    gl.uniform1f(pSky.at("uSignal"), look.signal);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const paintClouds = (look: TowerLook, list: readonly Cloud[], strength: number) => {
    over();
    pCloud.use();
    gpu.bind(pCloud, { uShares: nothing, uSky: skyMap });
    for (const c of list) {
      const piece = pieces.get(c.n);
      if (!piece) continue;
      // The banks in front of the near towers stay up in the deck when the lift has left it.
      const seen = strength * c.strength * share(piece) * (c.z < SCREENS[0].z && list === CLOUDS ? clamp01((look.day.eye - 780) / 60) : 1);
      if (seen < 0.01) continue;
      gpu.bind(pCloud, { uShares: piece.shares });
      gl.uniform4f(pCloud.at("uAt"), c.x, c.y, c.z, c.w);
      gl.uniform4f(pCloud.at("uLook"), (c.w * piece.h) / piece.w, c.turned, seen, c.melt);
      gl.uniform1f(pCloud.at("uFoot"), c.foot);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };

  const paintPlate = (look: TowerLook, n: PlateName, x: number, y: number, z: number, scale: number, own: number, turned: boolean, site: number) => {
    const piece = pieces.get(n);
    if (!piece?.own) return;
    gpu.bind(pPlate, { uShares: piece.shares, uOwn: piece.own });
    gl.uniform4f(pPlate.at("uAt"), x, y, z, piece.w * scale);
    gl.uniform4f(pPlate.at("uSize"), piece.h * scale, piece.below, turned ? 1 : 0, GREEN[n] ?? 0);
    const lampsOn = (0.3 + 0.75 * look.day.night[2]) * own;
    const colour = site === 0 ? VIOLET : ICE;
    const k = site < 0 ? 0 : (0.4 + 0.95 * Math.min(1, look.day.night[2] * 1.1)) * look.sites[site];
    gl.uniform4f(pPlate.at("uInner"), colour[0] * k, colour[1] * k, colour[2] * k, site < 0 ? 1 : look.sites[2 + site]);
    gl.uniform4f(pPlate.at("uGain"), 1.5, 1.2, lampsOn * (site < 0 ? 1 : 0.6 + 0.4 * look.sites[site]), share(piece));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const paintPieces = (look: TowerLook, mirrored: boolean) => {
    const { eye } = look.day;
    if (eye > 720) return;
    over();
    pPlate.use();
    gpu.bind(pPlate, { uShares: nothing, uOwn: nothing, uSky: skyMap });
    gl.uniform1f(pPlate.at("uMirror"), mirrored ? -1 : 1);
    for (const p of PROPS) if (p.site >= 0 ? !mirrored : eye < 250) paintPlate(look, p.n, p.x, p.y, p.z, p.scale, p.own, p.turned, p.site);
    if (mirrored || eye < 190) return;
    // The capsule hangs under the deck: the bridge in front of it hides its rail.
    const along = look.capsule * 104;
    if (Math.abs(look.capsule) < 1.02) paintPlate(look, "capsule", along * BRIDGE_SCALE, BRIDGE_FOOT_M + (deckAt(along) - 4.1) * BRIDGE_SCALE, BRIDGE_Z + 1, BRIDGE_SCALE, 0.7 + look.flare, false, -1);
    paintPlate(look, "bridge", 0, BRIDGE_FOOT_M, BRIDGE_Z, BRIDGE_SCALE, 1 + 1.6 * look.flare, false, -1);
  };
  const paintLamps = (mirrored: boolean) => {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    pSpark.use();
    gpu.bind(pSpark, { uSky: skyMap });
    gl.uniform1f(pSpark.at("uMirror"), mirrored ? -1 : 1);
    lamps.draw(0, lampCount);
  };

  const paintWater = (look: TowerLook) => {
    const { eye } = look.day;
    if (water && eye > WATER_GONE_M) {
      water.target.dispose();
      water = null;
    }
    if (eye > WATER_FROM_M) return;
    const below = Math.min(0.5, 1 - look.horizon / css.h + 0.01);
    if (!water || below > water.share) {
      water?.target.dispose();
      const part = Math.min(0.5, below + 0.04);
      water = { share: part, target: createSmoothTarget(gpu, width, Math.ceil(height * part), 2, "r11g11b10f") };
    }
    const { target } = water;
    target.begin();
    // The window's own projection, of which only the lower part is kept.
    gl.viewport(0, 0, width, height);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, width, target.flat.height);
    paintCity(look, true);
    paintSky(look, true);
    paintPieces(look, true);
    if (look.day.night[0] > 0.02) paintLamps(true);
    gl.disable(gl.SCISSOR_TEST);
    target.end();
  };

  /** The mobile of glass: light first, then sides, then faces, over a copy of what stands behind. */
  const paintVanes = (look: TowerLook) => {
    const wanted = look.vaneCount > 0;
    if (half && !wanted && look.day.eye < 700) {
      giveBack(half);
      half = null;
    }
    if (!wanted || !scene || !quart) return;
    half ??= gpu.target({ width: Math.max(1, width >> 1), height: Math.max(1, height >> 1), format: "r11g11b10f", levels: 5 });
    plain2d();
    full(pCopy, { uSource: scene.flat }, half, half.width, half.height);
    gl.bindTexture(gl.TEXTURE_2D, half.id);
    gl.generateMipmap(gl.TEXTURE_2D);
    gpu.draw(scene.flat, width, height);
    over();
    vanes.fill(look.vanes, look.vaneCount);
    pVane.use();
    gpu.bind(pVane, { uBehind: half, uNoise: noise, uFigures: etched, uSky: skyMap });
    const sun = sunDir(look.day);
    const px = width / css.w;
    const ahead = Math.max(0.05, -sun[2]);
    gl.uniform2f(pVane.at("uSunAt"), width / 2 + (FOCAL_CSS * px * sun[0]) / ahead, height - look.horizon * px + (FOCAL_CSS * px * sun[1]) / ahead);
    for (const part of [0, 2, 1]) {
      gl.uniform1f(pVane.at("uPart"), part);
      vanes.draw(0, look.vaneCount);
    }
  };

  const paintMist = (look: TowerLook, dt: number) => {
    if (!mist) return;
    const { pane } = look;
    plain2d();
    gpu.draw(mist, mist.width, mist.height);
    gl.enable(gl.BLEND);
    if (pane.strokeCount > 0) {
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      pWipe.use();
      gl.uniform2f(pWipe.at("uPage"), css.w, css.h);
      wipes.fill(pane.strokes, pane.strokeCount);
      wipes.draw(0, pane.strokeCount);
      pane.clear();
    }
    // Breath comes back in half a minute.
    const back = 1 - Math.exp(-dt / 11);
    if (back > 0) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      pLevel.use();
      gl.uniform4f(pLevel.at("uLevel"), back, back, back, back);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };

  const setFinish = (p: Program, look: TowerLook) => {
    gl.uniform4fv(p.at("uWords[0]"), look.words);
    gl.uniform1fv(p.at("uCaps[0]"), look.caps);
    gl.uniform4fv(p.at("uShadow"), look.shadow);
  };

  const watch = gpu.stopwatch();

  return {
    resize(w, h, size, scale, isFull) {
      canvasW = w;
      canvasH = h;
      css = size;
      rich = isFull;
      width = Math.max(2, Math.round(w * scale));
      height = Math.max(2, Math.round(h * scale));
      scene?.dispose();
      water?.target.dispose();
      water = null;
      giveBack(half, quart, disc, soft, mist, breath);
      half = null;
      scene = createSmoothTarget(gpu, width, height, 2, "r11g11b10f");
      quart = gpu.target({ width: Math.max(1, width >> 2), height: Math.max(1, height >> 2), format: "r11g11b10f" });
      disc = gpu.target({ width: Math.max(1, width >> 2), height: Math.max(1, height >> 2), format: "r11g11b10f" });
      soft = gpu.target({ width: Math.max(1, width >> 4), height: Math.max(1, height >> 4), format: "r11g11b10f" });
      bloom.resize(width, height, isFull);
      mist = gpu.target({ width: Math.max(1, Math.round(size.w / 2)), height: Math.max(1, Math.round(size.h / 2)), format: "r16f" });
      gpu.draw(mist, mist.width, mist.height);
      gl.clearColor(1, 1, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.clearColor(0, 0, 0, 0);
      const [columns, rows] = [192, 96];
      let a = 7;
      const grain = () => {
        a = (a * 16807) % 2147483647;
        return a / 2147483647;
      };
      breath = gpu.texture({ width: columns, height: rows, format: "rgba8" });
      gl.bindTexture(gl.TEXTURE_2D, breath.id);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, columns, rows, gl.RGBA, gl.UNSIGNED_BYTE, breathPicture(columns, rows, size.w, size.h, size.gutter, grain));
      skyKey = "";
    },

    async furnish(set, base, stop) {
      // What the reader can see first comes first; every picture is one short step.
      const order: readonly PlateName[] = ["plain", "tall-a", "tall-b", "roll-a", "roll-b", "veil", "hizumi", "ruin", "bridge", "capsule", "glasshouse", "tree-a", "tree-b"];
      const upload = (picture: ImageBitmap): Texture => {
        const texture = gpu.texture({ width: picture.width, height: picture.height, format: "rgba8", mips: true });
        gl.bindTexture(gl.TEXTURE_2D, texture.id);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, picture);
        gl.generateMipmap(gl.TEXTURE_2D);
        picture.close();
        return texture;
      };
      const loading = order.map((n) => {
        const { shares, own } = set[n];
        const both = Promise.all([loadPicture(base + shares, stop), own === null ? null : loadPicture(base + own, stop)]);
        both.catch(() => {}); // the first one to fail is thrown below
        return [n, both] as const;
      });
      for (const [n, both] of loading) {
        const [shares, own] = await both;
        if (stop.aborted) return;
        await breathe();
        const first = upload(shares);
        if (own) await breathe();
        if (stop.aborted) return;
        pieces.set(n, { shares: first, own: own ? upload(own) : null, w: set[n].w, h: set[n].h, below: set[n].below, since: 0 });
      }
    },

    render(look, dt) {
      if (!scene || !quart || !disc || !soft || !mist || !breath) return;
      for (const piece of pieces.values()) piece.since += dt > 0 ? dt : 1;
      watch?.start();
      fillAir(look);
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, airScene);
      plain2d();
      const key = `${look.ride.toFixed(5)}:${look.rain.toFixed(2)}:${look.lightning.toFixed(3)}`;
      if (key !== skyKey) {
        skyKey = key;
        full(pTable, {}, skyMap, SKY_SIZE, SKY_SIZE);
      }
      paintWater(look);

      scene.begin();
      plain2d();
      if (look.panelCount > 0) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.ALWAYS);
        pMask.use();
        panels.fill(look.panels, look.panelCount);
        panels.draw(0, look.panelCount);
      }
      paintCity(look, false);
      paintSky(look, false);
      if (look.day.eye < DECK[0]) {
        pGround.use();
        gpu.bind(pGround, { uWater: water?.target.flat ?? nothing, uNoise: noise, uSky: skyMap });
        gl.uniform2f(pGround.at("uPool"), POOL[0], POOL[1]);
        gl.uniform2f(pGround.at("uMirrored"), water?.share ?? 1, water && look.day.eye <= WATER_FROM_M ? 1 : 0);
        gl.uniform4fv(pGround.at("uRings[0]"), look.rings);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      const cover = plainHere(look);
      if (cover > 0) {
        over();
        pPlain.use();
        gpu.bind(pPlain, { uPlain: pieces.get("plain")?.shares ?? nothing, uSky: skyMap });
        gl.uniform1f(pPlain.at("uPlainHere"), cover);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      const high = Math.min(1, Math.max(0, (look.day.eye - 500) / 170));
      if (high > 0) paintClouds(look, CLOUDS, high);
      if (look.lowClouds > 0.01 && look.day.eye < 700) paintClouds(look, LOW_CLOUDS, look.lowClouds * Math.min(1, (700 - look.day.eye) / 150));
      paintPieces(look, false);
      if (look.day.night[0] > 0.02) paintLamps(false);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      scene.end();

      paintVanes(look);
      if (look.lineCount > 0) {
        plain2d();
        gpu.draw(scene.flat, width, height);
        over();
        pLine.use();
        lines.fill(look.lines, look.lineCount);
        lines.draw(0, look.lineCount);
      }

      // The pane: lamps out of focus, the very soft view, breath and drops, then the lift itself.
      plain2d();
      pQuart.use();
      gl.uniform2f(pQuart.at("uTexel"), 1 / width, 1 / height);
      full(pQuart, { uSource: scene.flat }, quart, quart.width, quart.height);
      pDisc.use();
      gl.uniform2f(pDisc.at("uTexel"), 1 / quart.width, 1 / quart.height);
      gl.uniform1f(pDisc.at("uRadius"), (16 * width) / css.w / 4);
      full(pDisc, { uSource: quart }, disc, disc.width, disc.height);
      gl.uniform1f(pDisc.at("uRadius"), (44 * width) / css.w / 4);
      full(pDisc, { uSource: quart }, soft, soft.width, soft.height);
      bloom.render(scene.flat, 0.62, 0.9);
      paintMist(look, dt);

      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, airCanvas);
      plain2d();
      pPane.use();
      setFinish(pPane, look);
      const beam = sunDir(look.day);
      // A sun far outside the window still sends its beams from a corner of it.
      const ahead = Math.max(0.05, -beam[2]);
      const [bx, by] = [(FOCAL_CSS * beam[0]) / ahead, (-FOCAL_CSS * beam[1]) / ahead];
      const nearer = Math.min(1, (css.w * 0.95) / Math.hypot(bx, by));
      gl.uniform4f(pPane.at("uTouch"), rich ? 0.085 : 0, css.w / 2 + bx * nearer, look.horizon + by * nearer - (1 - nearer) * css.h * 0.5, within(look.day.eye));
      gl.uniform1f(pPane.at("uRise"), look.travel);
      gl.uniform4f(pPane.at("uClear"), SCREEN_CSS, look.figure.at, 46, 0.9 * look.figure.amount);
      full(pPane, { uScene: scene.flat, uBloom: bloom.levels[0] ?? nothing, uDisc: disc, uWide: soft, uMist: mist, uBreath: breath, uNoise: noise }, null, canvasW, canvasH);
      over();
      if (look.pane.dropCount > 0) {
        pDrop.use();
        gpu.bind(pDrop, { uScene: scene.flat, uDisc: disc, uWide: soft });
        setFinish(pDrop, look);
        drops.fill(look.pane.drops, look.pane.dropCount);
        drops.draw(0, look.pane.dropCount);
      }
      pLift.use();
      gpu.bind(pLift, { uScene: scene.flat, uDisc: disc, uWide: soft });
      setFinish(pLift, look);
      gl.uniform4f(pLift.at("uCar"), look.car[0], look.car[1], look.car[2], look.car[3]);
      gl.uniform1f(pLift.at("uTravel"), look.travel);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 2);
      gl.disable(gl.BLEND);
      watch?.stop();
    },

    gpuMs: () => watch?.read() ?? null,
    dispose() {
      scene?.dispose();
      water?.target.dispose();
      gpu.dispose();
    },
  };
}
