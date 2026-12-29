// Paints the December town. Each plane of a place is drawn on the coarse grid of its art a few times a second, as paint
// numbers; every frame the planes are laid together at the screen's fineness with the palette of the hour.

import { breathe, type Gpu, type Program, type Target, type Texture } from "../gl-core";
import bitsFrag from "../shaders/town/bits.frag.glsl?raw";
import bitsVert from "../shaders/town/bits.vert.glsl?raw";
import finalFrag from "../shaders/town/final.frag.glsl?raw";
import head from "../shaders/town/head.glsl?raw";
import litFrag from "../shaders/town/lit.frag.glsl?raw";
import screenVert from "../shaders/town/screen.vert.glsl?raw";
import sheetFrag from "../shaders/town/sheet.frag.glsl?raw";
import skyFrag from "../shaders/town/sky.frag.glsl?raw";
import waterFrag from "../shaders/town/water.frag.glsl?raw";
import type { Art, Pixels, Poses } from "./art";
import { PAINTS, paintNumber, paletteAt, type Paint } from "./paints";
import { MAX_HALOS, MAX_PLANES, MAX_SPECKS, PlaceStage, type Bits, type Part } from "./stage";
import { momentAt, moonAt, sunAt, type Moment, type PlaceKey } from "./town-core";
import { PLATE_H, PLATE_W, type PlaceModule } from "./types";

/** The art moves this many times a second. */
const TICKS = 15;
/** Art pixels drawn beyond the window on each side, for the camera's sway. */
const PAD_X = 24;
const PAD_Y = 10;
/** Widest and highest view the pictures can fill, in art pixels. */
const VIEW_W = 480;
const VIEW_H = 290;
/** CSS pixels to one art pixel. */
const ART_PX = 4;
/** Bottom row of the view on the author's screen, and the height of that view. */
const FLOOR = 256;
const FLOOR_H = 184;
/** Shader time starts over every hour, because a float cannot count seconds since 1970. */
const LAP_S = 3600;

/** Each paint one step further into the shade. */
const DARKER: Partial<Record<Paint, Paint>> = {
  night: "ink", indigo: "night", slate: "indigo", peri: "slate", haze: "slate", mist: "peri", white: "haze", aqua: "teal", teal: "deep", deep: "night",
  plum: "ink", mauve: "plum", coral: "mauve", peach: "coral", cream: "amber", amber: "coral", red: "mauve", pinkl: "peri", pinkm: "slate", pinkd: "slate",
  sky1: "indigo", sky2: "indigo", sky3: "sky1", sky4: "slate",
};
const DARK = new Float32Array(32).map((_, i) => (i < PAINTS.length ? paintNumber(DARKER[PAINTS[i]] ?? "ink") / 255 : 1));

export interface Eye {
  /** -1 to 1 across and down the window. */
  x: number;
  y: number;
}

export interface Shown {
  place: PlaceKey;
  /** The place it melts in over, and how far, 0 to 1. */
  over: { place: PlaceKey; mix: number } | null;
}

export interface TownRenderer {
  resize(width: number, height: number, cssRatio: number): void;
  /** Uploads a place; it can be drawn once this resolves. */
  open(place: PlaceKey, module: PlaceModule, art: Art): Promise<void>;
  has(place: PlaceKey): boolean;
  /** Lets go of every place that is not named. */
  keep(...places: PlaceKey[]): void;
  draw(ms: number, shown: Shown, eye: Eye): void;
  /** Screen pixels to one art pixel, and the plate pixel in the window's corner. */
  readonly grid: { k: number; w: number; h: number; x: number; y: number };
}

interface Room {
  module: PlaceModule;
  stage: PlaceStage;
  pictures: (Texture | null)[];
  props: Texture | null;
  parts: { picture: Texture; ramp: Texture; cuts: readonly number[][] } | null;
  targets: Target[];
  scratch: Target;
  tick: number;
}

export async function createTownRenderer(gpu: Gpu, common: Art): Promise<TownRenderer> {
  const { gl } = gpu;
  const pass = (body: string) => gpu.program(screenVert, head + body);
  const [sky, sheet, water, bits, lit, final] = await Promise.all([
    pass(skyFrag), pass(sheetFrag), pass(waterFrag), gpu.program(bitsVert, head + bitsFrag), gpu.program(bitsVert, head + litFrag), gpu.program(screenVert, finalFrag),
  ]);

  const upload = (from: Pixels): Texture => {
    const made = gpu.texture({ width: from.w, height: from.h, layers: from.layers > 1 ? from.layers : undefined, format: from.channels === 1 ? "r8" : "rgba8", filter: "nearest" });
    const format = from.channels === 1 ? gl.RED : gl.RGBA;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.bindTexture(made.target, made.id);
    if (from.layers > 1) gl.texSubImage3D(made.target, 0, 0, 0, 0, from.w, from.h, from.layers, format, gl.UNSIGNED_BYTE, from.data);
    else gl.texSubImage2D(made.target, 0, 0, 0, from.w, from.h, format, gl.UNSIGNED_BYTE, from.data);
    return made;
  };
  const strip = (width: number, format: "r8" | "rgba8") => gpu.texture({ width, height: 1, format, filter: "nearest" });
  const refill = (texture: Texture, data: Uint8Array, format: GLenum) => {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.bindTexture(gl.TEXTURE_2D, texture.id);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, texture.width, 1, format, gl.UNSIGNED_BYTE, data);
  };

  const clouds = upload(common.pictures.clouds);
  const people = upload(common.pictures.people);
  const poses = common.data.poses as Poses;
  const palette = strip(256, "rgba8");
  const circuits = strip(256, "r8");
  const colours = paletteAt(0);
  let paletteAtHour = -1;

  const blank = gpu.vertexArray();
  const instances = gpu.vertexArray();
  const buffer = gpu.buffer(new Float32Array(8), gl.DYNAMIC_DRAW);
  gl.bindVertexArray(instances);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }

  const rooms = new Map<PlaceKey, Room>();
  let width = 0;
  let height = 0;
  let k = 1;
  let viewW = 0;
  let viewH = 0;
  let wide = 1;
  let high = 1;
  let org = [0, 0];

  const surfaces = (planes: number) => Array.from({ length: planes + 1 }, () => gpu.target({ width: wide, height: high, format: "r8", filter: "nearest" }));

  const into = (target: Target) => {
    gpu.draw(target, wide, high);
    gl.clearColor(1, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };
  const begin = (program: Program, t: number, array = blank) => {
    program.use();
    gl.uniform2i(program.at("uOrg"), org[0], org[1]);
    gl.uniform1i(program.at("uH"), high);
    gl.uniform1f(program.at("uT"), t % LAP_S);
    gl.bindVertexArray(array);
  };
  const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const paint = (name: Paint) => paintNumber(name) / 255;

  const drawBits = (room: Room, list: Bits, program: Program, t: number) => {
    if (list.count === 0) return;
    begin(program, t, instances);
    gl.uniform2f(program.at("uSize"), wide, high);
    if (program === bits) {
      gpu.bind(program, { uPeople: people, uProps: room.props ?? people });
      gl.uniform1fv(program.at("uDark"), DARK);
      gl.uniform4f(program.at("uFlame"), paint("cream"), paint("amber"), paint("coral"), paint("red"));
    } else if (room.parts) {
      gpu.bind(program, { uParts: room.parts.picture, uRamp: room.parts.ramp, uCircuits: circuits });
      gl.uniform4fv(program.at("uFire"), room.stage.fire);
      gl.uniform3fv(program.at("uCold"), room.stage.cold);
      const [thingWarm, wallWarm, thingCold, wallCold] = room.parts.cuts;
      gl.uniform4fv(program.at("uWarmCut"), [...thingWarm, ...wallWarm]);
      gl.uniform4fv(program.at("uColdCut"), [...thingCold, ...wallCold]);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, list.data.subarray(0, list.count * 8), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.count);
  };

  const drawSky = (room: Room, m: Moment) => {
    const spec = room.module.sky;
    into(room.targets[0]);
    if (spec) {
      const [left, right, top] = spec.path;
      const place = (body: { across: number; up: number } | null, r: number): [number, number, number] =>
        body ? [left + (right - left) * body.across, spec.horizon + 12 - (spec.horizon + 12 - top) * body.up, r] : [0, 0, 0];
      const dark = room.stage.dark;
      const moon = dark > 0.4 ? moonAt(m) : null;
      const sun = sunAt(m);
      begin(sky, m.t);
      gpu.bind(sky, { uCloud: clouds });
      gl.uniform4i(sky.at("uBand"), spec.top, spec.horizon, Math.floor((spec.clouds ?? 0) - m.t * 0.3) % clouds.width, spec.clouds === null ? 0 : 1);
      gl.uniform4f(sky.at("uTones"), paint("sky1"), paint("sky2"), paint("sky3"), paint("sky4"));
      gl.uniform4f(sky.at("uMoon"), ...place(moon, 10), moon?.phase ?? 0);
      gl.uniform4f(sky.at("uSun"), ...place(sun && sun.up < 0.4 ? sun : null, 8), 0);
      gl.uniform1f(sky.at("uStars"), dark);
      gl.uniform4f(sky.at("uInk"), paint("white"), paint("mist"), paint("cream"), paint("amber"));
      fill();
    }
    drawBits(room, room.stage.bits[0], bits, m.t);
  };

  const paintRoom = (room: Room, m: Moment) => {
    const { stage, module } = room;
    stage.begin(m);
    module.live(stage);
    refill(circuits, stage.circuits, gl.RED);
    gl.disable(gl.BLEND);
    drawSky(room, m);
    module.planes.forEach((_, i) => {
      const plane = i + 1;
      const wet = stage.waters[plane];
      into(wet ? room.scratch : room.targets[plane]);
      const picture = room.pictures[i];
      if (picture) {
        begin(sheet, m.t);
        gpu.bind(sheet, { uSheet: picture, uCircuits: circuits });
        gl.uniform2i(sheet.at("uShift"), Math.round(stage.shifts[plane]) % picture.width, picture.width > PLATE_W ? 1 : 0);
        fill();
      }
      drawBits(room, stage.parts[plane], lit, m.t);
      drawBits(room, stage.bits[plane], bits, m.t);
      if (!wet) return;
      into(room.targets[plane]);
      begin(water, m.t);
      gpu.bind(water, { uAbove: room.scratch, uSky: room.targets[0] });
      gl.uniform4i(water.at("uWater"), wet.line, wet.gap, wet.left, wet.right);
      gl.uniform1i(water.at("uIce"), wet.ice ? 1 : 0);
      gl.uniform1fv(water.at("uDark"), DARK);
      gl.uniform3f(water.at("uGlint"), paint("peri"), paint("haze"), paint("night"));
      fill();
    });
  };

  const show = (room: Room, t: number, eye: Eye, melt: number) => {
    const { stage, module } = room;
    const layers = module.planes.length + 1;
    gpu.draw(null, width, height);
    final.use();
    gl.bindVertexArray(blank);
    const pictures: Record<string, Texture> = { uPal: palette };
    for (let i = 0; i < MAX_PLANES; i++) pictures[`uL${i}`] = room.targets[Math.min(i, layers - 1)];
    gpu.bind(final, pictures);
    gl.uniform1i(final.at("uLayers"), layers);
    gl.uniform2f(final.at("uRes"), width, height);
    gl.uniform2f(final.at("uPad"), PAD_X, PAD_Y);
    gl.uniform1f(final.at("uK"), k);
    gl.uniform1f(final.at("uMelt"), melt);
    const x = 5.5 * Math.sin(t * 0.13) + 4.5 * eye.x;
    const y = 0.8 * Math.sin(t * 0.17 + 1) + 1.6 * eye.y;
    const off = new Float32Array(MAX_PLANES * 2);
    for (let i = 0; i < layers; i++) {
      const depth = i === 0 ? 0.08 : module.planes[i - 1].depth;
      off[i * 2] = Math.round(x * depth * k);
      off[i * 2 + 1] = Math.round(y * depth * 0.5 * k);
    }
    gl.uniform2fv(final.at("uOff"), off);
    const glow = new Float32Array(MAX_HALOS * 4);
    const glowInk = new Float32Array(MAX_HALOS * 4);
    stage.halos.forEach(({ x: hx, y: hy, r, strength, tint, plane }, i) => {
      glow.set([hx - org[0], hy - org[1], r, strength], i * 4);
      glowInk.set([...(tint ?? [1, 0.72, 0.4]), plane], i * 4);
    });
    gl.uniform4fv(final.at("uGlow"), glow);
    gl.uniform4fv(final.at("uGlowInk"), glowInk);
    const disc = new Float32Array(MAX_SPECKS * 4);
    const discInk = new Float32Array(MAX_SPECKS * 4);
    const flake = paintNumber("white") * 4;
    stage.spots.forEach(([sx, sy, r, strength, kind, plane], i) => {
      disc.set([sx - org[0], sy - org[1], r, strength], i * 4);
      if (kind === 0) discInk.set([colours[flake] / 255, colours[flake + 1] / 255, colours[flake + 2] / 255, plane], i * 4);
      else discInk.set([1, 0.68, 0.36, plane], i * 4);
    });
    gl.uniform4fv(final.at("uDisc"), disc);
    gl.uniform4fv(final.at("uDiscInk"), discInk);
    gl.uniform1i(final.at("uDiscs"), stage.spots.length);
    fill();
  };

  return {
    get grid() {
      return { k, w: viewW, h: viewH, x: org[0] + PAD_X, y: org[1] + PAD_Y };
    },
    has: (place) => rooms.has(place),
    resize(w, h, cssRatio) {
      width = w;
      height = h;
      k = Math.max(1, Math.round(ART_PX * cssRatio), Math.ceil(w / VIEW_W), Math.ceil(h / VIEW_H));
      viewW = Math.ceil(w / k) + 1;
      viewH = Math.ceil(h / k) + 1;
      const bottom = Math.min(PLATE_H - 2, Math.round(FLOOR + (viewH - FLOOR_H) * 0.5));
      org = [Math.round(PLATE_W / 2 - viewW / 2) - PAD_X, bottom - viewH - PAD_Y];
      if (wide === viewW + 2 * PAD_X && high === viewH + 2 * PAD_Y) return;
      wide = viewW + 2 * PAD_X;
      high = viewH + 2 * PAD_Y;
      for (const room of rooms.values()) {
        gpu.free(...room.targets, room.scratch);
        const made = surfaces(room.module.planes.length);
        Object.assign(room, { targets: made, scratch: gpu.target({ width: wide, height: high, format: "r8", filter: "nearest" }), tick: -1 });
      }
    },
    async open(place, module, art) {
      if (rooms.has(place)) return;
      const pictures: (Texture | null)[] = [];
      for (const { picture } of module.planes) {
        const from = picture ? art.pictures[picture] : undefined;
        if (picture && !from) throw new Error(`${place}: the art file has no picture "${picture}"`);
        pictures.push(from ? upload(from) : null);
        await breathe();
      }
      const props = art.pictures.props ? upload(art.pictures.props) : null;
      const parts = art.pictures.parts
        ? { picture: upload(art.pictures.parts), ramp: upload(art.pictures.ramp), cuts: (art.data.cuts as number[][]).map((row) => row.map(Math.log)) }
        : null;
      const stage = new PlaceStage(place, {
        poses,
        props: (art.data.props ?? {}) as Record<string, [number, number, number, number]>,
        parts: (art.data.parts ?? {}) as Record<string, Part>,
        data: art.data,
      });
      rooms.set(place, {
        module, stage, pictures, props, parts, tick: -1,
        targets: surfaces(module.planes.length),
        scratch: gpu.target({ width: wide, height: high, format: "r8", filter: "nearest" }),
      });
    },
    keep(...places) {
      for (const [place, room] of rooms) {
        if (places.includes(place)) continue;
        rooms.delete(place);
        gpu.free(...room.targets, room.scratch, ...[...room.pictures, room.props, room.parts?.picture, room.parts?.ramp].filter((t) => t != null));
      }
    },
    draw(ms, { place, over }, eye) {
      const tick = Math.floor((ms / 1000) * TICKS);
      const m = momentAt((tick / TICKS) * 1000);
      const hour = Math.floor(m.hour * 120);
      if (hour !== paletteAtHour) {
        paletteAtHour = hour;
        refill(palette, paletteAt(m.hour, colours), gl.RGBA);
      }
      for (const key of over ? [over.place, place] : [place]) {
        const room = rooms.get(key);
        if (!room) continue;
        if (room.tick !== tick) {
          room.tick = tick;
          paintRoom(room, m);
        }
        show(room, ms / 1000, eye, over && key === place ? over.mix : 1);
      }
    },
  };
}
