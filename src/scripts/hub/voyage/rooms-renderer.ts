// Draws the painted rooms: flat walls with a shader for each kind of surface, the same rooms upside down for the
// lacquered floor, pieces in the air, and a last pass that turns light into colour. rooms-core.ts says where things are.

import { breathe, type Gpu, type Program, type Target, type Texture } from "./gl-core";
import { createBloom, createInstances, createSmoothTarget, type SmoothTarget } from "./gpu-kit";
import { BIT_STRIDE, MAX_BITS } from "./rooms-air";
import { CEILING, DEPTH, DOOR, doorZ, HALF, openingAt, PANEL, RECESS, roomAt, ROOMS, type Rgb, type Vec3, type View } from "./rooms-core";
import bitsFrag from "./shaders/rooms/bits.frag.glsl?raw";
import bitsVert from "./shaders/rooms/bits.vert.glsl?raw";
import boxVert from "./shaders/rooms/box.vert.glsl?raw";
import finishFrag from "./shaders/rooms/finish.frag.glsl?raw";
import floorFrag from "./shaders/rooms/floor.frag.glsl?raw";
import groundFrag from "./shaders/rooms/ground.frag.glsl?raw";
import head from "./shaders/rooms/head.glsl?raw";
import lampFrag from "./shaders/rooms/lamp.frag.glsl?raw";
import lampVert from "./shaders/rooms/lamp.vert.glsl?raw";
import landFrag from "./shaders/rooms/land.frag.glsl?raw";
import trimFrag from "./shaders/rooms/trim.frag.glsl?raw";
import wallFrag from "./shaders/rooms/wall.frag.glsl?raw";
import screen from "./shaders/screen.vert.glsl?raw";

export const RINGS = 4;
export const LAMPS = 4;
/** The walls of a room in the order of their pictures. */
const SIDES = 3;
const GROUND = { width: 576, height: 266 };
/** Paint of a room that arrives while the reader is there comes in this time. */
const INK_S = 0.7;
const TIMED_EVERY = 12;
/** The door behind another reaches this far under its edge, so nobody sees past it. */
const TUCK = 0.06;
const LAND_M = 110;

export interface RoomsLook {
  t: number;
  view: View;
  candle: Vec3;
  /** Lamps of the reader's room, then of the next: x, y, z and how brightly each burns. */
  lamps: Float32Array;
  accent: Rgb;
  accentShare: number;
  /** Light running over the leaf: middle and radius, and how strong it still is. */
  rings: Float32Array;
  ringLight: Float32Array;
  bits: Float32Array;
  bitCount: number;
  dawn: number;
}

export interface RoomsRenderer {
  resize(width: number, height: number, scale: number, full: boolean): void;
  /** Paint of one room: left, end and right wall, then the heights of all three in one picture. */
  addRoom(room: number, images: readonly ImageBitmap[]): Promise<void>;
  addLand(image: ImageBitmap): void;
  render(look: RoomsLook): void;
  gpuMs(): number | null;
  dispose(): void;
}

/** Corners and edges of up to four strips, as box.vert.glsl wants them. */
interface Strips {
  from: Float32Array;
  across: Float32Array;
  up: Float32Array;
  place: Float32Array;
  count: number;
}

function strips(list: readonly { from: Vec3; across: Vec3; up: Vec3; along?: [number, number]; pane?: [number, number] }[]): Strips {
  const out: Strips = { from: new Float32Array(12), across: new Float32Array(12), up: new Float32Array(12), place: new Float32Array(16), count: list.length };
  list.forEach(({ from, across, up, along = [0, 0], pane = [0, 0] }, i) => {
    out.from.set(from, i * 3);
    out.across.set(across, i * 3);
    out.up.set(up, i * 3);
    out.place.set([...along, ...pane], i * 4);
  });
  return out;
}

const FOUR = [0, 1, 2, 3];
const TALL: Vec3 = [0, DOOR, 0];
const sideWall = (room: number, side: -1 | 1) =>
  strips(FOUR.map((i) => ({ from: [side * HALF, 0, side < 0 ? doorZ(room) - DEPTH + i * PANEL : doorZ(room) - i * PANEL], across: [0, 0, -side * PANEL], up: TALL, along: [i * PANEL, PANEL], pane: [0, PANEL] })));
/** Four doors; the middle two slide behind the others. */
const endWall = (room: number, open: number) =>
  strips(
    FOUR.map((i) => {
      const slides = i === 1 || i === 2;
      const tuck = slides ? TUCK : 0;
      const start = i * PANEL - (i === 1 ? tuck : 0);
      const shift = i === 1 ? -open * PANEL : i === 2 ? open * PANEL : 0;
      return { from: [start - HALF + shift, 0, doorZ(room) + (slides ? RECESS : 0)], across: [PANEL + tuck, 0, 0], up: TALL, along: [start, PANEL + tuck], pane: [i === 1 ? -tuck : 0, PANEL + tuck] };
    }),
  );
const HIGH: Vec3 = [0, CEILING - DOOR, 0];
const trimOf = (room: number) => {
  const [near, far] = [doorZ(room) - DEPTH, doorZ(room)];
  return strips([
    { from: [-HALF, DOOR, near], across: [0, 0, DEPTH], up: HIGH, along: [0, DEPTH] },
    { from: [-HALF, DOOR, far], across: [2 * HALF, 0, 0], up: HIGH, along: [0, 2 * HALF] },
    { from: [HALF, DOOR, far], across: [0, 0, -DEPTH], up: HIGH, along: [0, DEPTH] },
    { from: [-HALF, CEILING, near], across: [2 * HALF, 0, 0], up: [0, 0, DEPTH] },
  ]);
};
/** Direction of each wall and away from it: left, end, right. */
const FRAMES: readonly { along: Vec3; face: Vec3 }[] = [
  { along: [0, 0, 1], face: [1, 0, 0] },
  { along: [1, 0, 0], face: [0, 0, -1] },
  { along: [0, 0, -1], face: [-1, 0, 0] },
];

export async function createRoomsRenderer(gpu: Gpu, pieces: ImageBitmap): Promise<RoomsRenderer> {
  const { gl } = gpu;
  const blank = gpu.vertexArray();
  const sketch = head.replace("\n", "\n#define SKETCH\n");
  const bloomed = createBloom(gpu, blank);
  const [pWall, pWallSketch, pTrim, pFloor, pLand, pLamp, pBits, pGround, pFinish] = await Promise.all([
    gpu.program(boxVert, head + wallFrag),
    gpu.program(boxVert, sketch + wallFrag),
    gpu.program(boxVert, head + trimFrag),
    gpu.program(boxVert, head + floorFrag),
    gpu.program(boxVert, head + landFrag),
    gpu.program(lampVert, head + lampFrag),
    gpu.program(bitsVert, bitsFrag),
    gpu.program(screen, groundFrag),
    gpu.program(screen, finishFrag),
  ]);
  const bloom = await bloomed;
  const bits = createInstances(gpu, blank, BIT_STRIDE, MAX_BITS);
  const watch = gpu.stopwatch();
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");

  const upload = (image: ImageBitmap, options: { levels?: number; format?: "rgba8" | "r8"; clear?: boolean } = {}): Texture => {
    const { format = "rgba8", levels } = options;
    const texture = gpu.texture({ width: image.width, height: image.height, format, mips: true, levels });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture.id);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, format === "r8" ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    // The side walls are seen along their length.
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    image.close();
    return texture;
  };
  /** A wall without its plants yet, and rooms without a view. */
  const nothing = gpu.texture({ width: 1, height: 1, format: "rgba8" });
  gl.bindTexture(gl.TEXTURE_2D, nothing.id);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const loose = upload(pieces);

  const paint: (Texture | undefined)[] = [];
  const rise: (Texture | undefined)[] = [];
  const ground: (Target | undefined)[] = [];
  const inkFrom = Array.from({ length: ROOMS }, () => Infinity);
  let land: Texture | null = null;
  let landFrom = Infinity;
  let now = 0;

  const walls = Array.from({ length: ROOMS }, (_, room) => [sideWall(room, -1), endWall(room, 0), sideWall(room, 1)]);
  const trims = Array.from({ length: ROOMS }, (_, room) => trimOf(room));

  let scene: SmoothTarget | null = null;
  let mirror: Target | null = null;
  let outWidth = 0;
  let outHeight = 0;
  let width = 0;
  let height = 0;
  let frames = 0;
  let gone = false;

  /** Clouds, stream and wear of one wall; made the first time it is asked for, which must not be in the middle of a pass. */
  const groundOf = (layer: number): Target => {
    const made = ground[layer];
    if (made) return made;
    const target = gpu.target({ ...GROUND, format: "rgba16f" });
    pGround.use();
    gl.uniform1f(pGround.at("uLayer"), layer);
    gl.uniform2f(pGround.at("uSize"), GROUND.width, GROUND.height);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(blank);
    gpu.draw(target, GROUND.width, GROUND.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ground[layer] = target;
    return target;
  };

  const place = (program: Program, { from, across, up, place: at, count }: Strips) => {
    gl.uniform3fv(program.at("uFrom"), from);
    gl.uniform3fv(program.at("uAcross"), across);
    gl.uniform3fv(program.at("uUp"), up);
    gl.uniform4fv(program.at("uPlace"), at);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  };

  /** What every program of a pass needs: `side` is -1 for the picture in the floor. */
  const use = (program: Program, look: RoomsLook, side: 1 | -1) => {
    const { eye, turn, focal, w, h } = look.view;
    program.use();
    gl.uniform3f(program.at("uEye"), eye[0], side * eye[1], eye[2]);
    gl.uniform4f(program.at("uLens"), (2 * focal) / w, (2 * focal) / h, turn[0], turn[1]);
    gl.uniform1f(program.at("uSide"), side);
    gl.uniform1f(program.at("uTime"), look.t);
    gl.uniform4fv(program.at("uLamps"), look.lamps);
  };

  /** The reader's room, how far its doors stand open, and the rooms in sight: never more than the next one. */
  const inSight = ({ eye }: View) => {
    const first = roomAt(eye[2]);
    const opening = openingAt(first, eye[2]);
    return { first, opening, seen: opening > 0 && first < ROOMS - 1 ? [first, first + 1] : [first] };
  };

  const drawRooms = (look: RoomsLook, side: 1 | -1) => {
    const { eye } = look.view;
    const { first, opening, seen } = inSight(look.view);

    const pWalls = side < 0 ? pWallSketch : pWall;
    use(pWalls, look, side);
    gl.uniform3fv(pWalls.at("uCandle"), look.candle);
    gl.uniform4f(pWalls.at("uAccent"), ...look.accent, look.accentShare);
    gl.uniform4fv(pWalls.at("uRings"), look.rings);
    gl.uniform1fv(pWalls.at("uRingLight"), look.ringLight);
    for (const room of seen) {
      gl.uniform1i(pWalls.at("uSeason"), room);
      gl.uniform1i(pWalls.at("uOwn"), room === first ? 0 : 2);
      gl.uniform1f(pWalls.at("uInk"), Math.min(1, Math.max(0, (now - inkFrom[room]) / INK_S)));
      for (let i = 0; i < SIDES; i += 1) {
        const layer = room * SIDES + i;
        gpu.bind(pWalls, { uPaint: paint[layer] ?? nothing, uRise: rise[room] ?? nothing, uGround: groundOf(layer) });
        gl.uniform1f(pWalls.at("uLayer"), layer);
        gl.uniform3fv(pWalls.at("uAlong"), FRAMES[i].along);
        gl.uniform3fv(pWalls.at("uFace"), FRAMES[i].face);
        place(pWalls, i === 1 && room === first && opening > 0 ? endWall(room, opening) : walls[room][i]);
      }
    }

    use(pLamp, look, side);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, LAMPS);

    use(pTrim, look, side);
    for (const room of seen) {
      gl.uniform1i(pTrim.at("uSeason"), room);
      place(pTrim, trims[room]);
    }

    if (side > 0 && mirror) {
      use(pFloor, look, side);
      gpu.bind(pFloor, { uMirror: mirror });
      const from = eye[2] + 0.1;
      place(pFloor, strips([{ from: [-HALF, 0, from], across: [2 * HALF, 0, 0], up: [0, 0, doorZ(ROOMS - 1) - from] }]));
    }

    if (first === ROOMS - 1 && opening > 0) {
      use(pLand, look, side);
      gpu.bind(pLand, { uLand: land ?? nothing });
      gl.uniform1f(pLand.at("uHere"), Math.min(1, Math.max(0, (now - landFrom) / INK_S)));
      gl.uniform1f(pLand.at("uDawn"), look.dawn);
      place(pLand, strips([{ from: [eye[0] - 1.4 * LAND_M, side * eye[1] - 0.7 * LAND_M, eye[2] + LAND_M], across: [2.8 * LAND_M, 0, 0], up: [0, 1.8 * LAND_M, 0] }]));
    }
  };

  return {
    resize(nextWidth, nextHeight, scale, full) {
      outWidth = nextWidth;
      outHeight = nextHeight;
      width = Math.max(2, Math.round(nextWidth * scale));
      height = Math.max(2, Math.round(nextHeight * scale));
      scene?.dispose();
      if (mirror) gpu.free(mirror);
      scene = createSmoothTarget(gpu, width, height, full ? 4 : 0, "r11g11b10f");
      mirror = gpu.target({ width: Math.max(2, width >> 1), height: Math.max(2, height >> 1), format: "rgba16f" }, true);
      bloom.resize(width, height, full);
    },

    async addRoom(room, images) {
      for (let i = 0; i < SIDES; i += 1) {
        // One wall at a time, so that no upload holds the page up for long.
        if (gone) {
          for (const image of images.slice(i)) image.close();
          return;
        }
        paint[room * SIDES + i] = upload(images[i], { levels: 6 });
        groundOf(room * SIDES + i);
        await breathe();
      }
      if (gone) return images[SIDES].close();
      rise[room] = upload(images[SIDES], { format: "r8", levels: 5 });
      // The first room is there from its first frame on; the others may be in sight already.
      inkFrom[room] = room === 0 ? -Infinity : now;
    },

    addLand(image) {
      if (gone) return image.close();
      land = upload(image, { levels: 4 });
      landFrom = now;
    },

    render(look) {
      if (!scene || !mirror) return;
      now = look.t;
      const timed = frames++ % TIMED_EVERY === 0;
      if (timed) watch?.start();
      gl.bindVertexArray(blank);
      gl.disable(gl.BLEND);
      for (const room of inSight(look.view).seen) for (let i = 0; i < SIDES; i += 1) groundOf(room * SIDES + i);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 1);
      gpu.draw(mirror, mirror.width, mirror.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      drawRooms(look, -1);
      scene.begin();
      drawRooms(look, 1);

      if (look.bitCount > 0) {
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        use(pBits, look, 1);
        gpu.bind(pBits, { uPieces: loose });
        gl.uniform3fv(pBits.at("uCandle"), look.candle);
        bits.fill(look.bits, look.bitCount);
        bits.draw(0, look.bitCount);
        gl.disable(gl.BLEND);
      }
      gl.disable(gl.DEPTH_TEST);
      scene.end();

      bloom.render(scene.flat, 0.92, 0.8);
      pFinish.use();
      gpu.bind(pFinish, { uScene: scene.flat, uBloom: bloom.levels[0] ?? nothing });
      gl.uniform1f(pFinish.at("uBloomGain"), bloom.levels.length > 0 ? 0.32 : 0);
      gl.uniform1f(pFinish.at("uTime"), look.t % 97);
      gpu.draw(null, outWidth, outHeight);
      gl.bindVertexArray(blank);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (timed) watch?.stop();
    },

    gpuMs: () => watch?.read() ?? null,
    dispose() {
      gone = true;
      gpu.dispose();
    },
  };
}
