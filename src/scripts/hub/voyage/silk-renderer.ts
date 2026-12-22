// Draws the silk: a pass that works out where every point of every strand is, a pass that keeps the strands as
// plucked strings, then the night, the strands with their mirror image in the water, glow and print.

import type { Gpu, Program, Target, Texture } from "./gl-core";
import type { QualityStep } from "./governor-core";
import { createBloom, createInstances } from "./gpu-kit";
import screen from "./shaders/screen.vert.glsl?raw";
import common from "./shaders/silk/common.glsl?raw";
import blendFragment from "./shaders/silk/blend.frag.glsl?raw";
import dustVertex from "./shaders/silk/dust.vert.glsl?raw";
import finishFragment from "./shaders/silk/finish.frag.glsl?raw";
import glowFragment from "./shaders/silk/glow.frag.glsl?raw";
import lineFragment from "./shaders/silk/line.frag.glsl?raw";
import lineVertex from "./shaders/silk/line.vert.glsl?raw";
import markVertex from "./shaders/silk/mark.vert.glsl?raw";
import skyFragment from "./shaders/silk/sky.frag.glsl?raw";
import starVertex from "./shaders/silk/star.vert.glsl?raw";
import stringsFragment from "./shaders/silk/strings.frag.glsl?raw";
import whaleVertex from "./shaders/silk/whale.vert.glsl?raw";
import { POINTS, STRANDS, type BuiltForm } from "./silk-shape";
import { STAR_STRIDE } from "./silk-stars";
import { WHALE_PX } from "./silk-whale";
import { WHALE_POINTS, WHALE_STRANDS, whaleBody } from "./silk-whale-body";

/** One frame in this many is timed on the GPU. */
const TIMED_EVERY = 24;
export const RING_SLOTS = 8;
export const MARK_STRIDE = 8;
export const MAX_MARKS = 380;
const DUST = 640;

type Four = readonly [number, number, number, number];
export interface SilkLook {
  t: number;
  scroll: number;
  end: number;
  /** Window y of the pool's middle and of the shore. */
  pool: number;
  shore: number;
  column: readonly [number, number];
  gutter: number;
  /** Window y of the canvas's top edge, and its height. */
  sheet: readonly [number, number];
  /** The two forms the silk is between, how far, and the scroll positions they belong to. */
  a: number;
  b: number;
  between: number;
  homes: readonly [number, number];
  turn: Four;
  loose: Four;
  woven: Four;
  twist: Four;
  koi: Four;
  gather: Four;
  shine: Four;
  /** The pointer's way over the last frame, or a tap; null when nothing touched the silk. */
  touch: { path: Four; reach: number; force: number } | null;
  night: Four;
  tint: readonly [number, number, number];
  moon: Four;
  rings: Float32Array;
  falls: Float32Array;
  fallLight: Float32Array;
  marks: Float32Array;
  markCount: number;
  words: Float32Array;
  /** The whale in the pool; null while it is not there. */
  whale: { spine: Float32Array; light: number; beat: number; fins: number } | null;
}

export interface SilkRenderer {
  setForm(index: number, form: BuiltForm): void;
  /** No string swings any more. */
  settle(): void;
  resize(width: number, height: number, cssWidth: number, cssHeight: number, quality: QualityStep): void;
  render(look: SilkLook): void;
  gpuMs(): number | null;
  dispose(): void;
}

export async function createSilkRenderer(gpu: Gpu, image: ImageBitmap, stars: Float32Array, signal: AbortSignal): Promise<SilkRenderer> {
  const { gl } = gpu;
  const pass = (fragment: string) => gpu.program(screen, common + fragment);
  const drawn = (vertex: string, fragment: string) => gpu.program(common + vertex, common + fragment);
  /** For what may come a moment later: the first picture does not wait for its program. */
  const later = (program: Promise<Program>, use: (ready: Program) => void) =>
    program.then(use, (error: unknown) => {
      if (!signal.aborted) console.error(error);
    });
  let pWhale: Program | null = null;
  let pStrings: Program | null = null;
  void later(drawn(whaleVertex, lineFragment), (ready) => (pWhale = ready));
  void later(pass(stringsFragment), (ready) => (pStrings = ready));
  const [pBlend, pSky, pFinish, pLine, pStar, pMark, pDust] = await Promise.all([
    pass(blendFragment),
    pass(skyFragment),
    pass(finishFragment),
    drawn(lineVertex, lineFragment),
    drawn(starVertex, glowFragment),
    drawn(markVertex, glowFragment),
    drawn(dustVertex, glowFragment),
  ]);
  const blank = gpu.vertexArray();
  gl.bindVertexArray(blank);
  gl.disable(gl.DEPTH_TEST);
  const bloom = await createBloom(gpu, blank);

  const sky = gpu.texture({ width: image.width, height: image.height, format: "rgba8" });
  gl.bindTexture(sky.target, sky.id);
  gl.texSubImage2D(sky.target, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, image);
  image.close();

  const body = gpu.texture({ width: WHALE_POINTS, height: WHALE_STRANDS, format: "rgba32f", filter: "nearest" });
  gl.bindTexture(body.target, body.id);
  gl.texSubImage2D(body.target, 0, 0, 0, WHALE_POINTS, WHALE_STRANDS, gl.RGBA, gl.FLOAT, whaleBody());

  const table = (width: number, height: number) => gpu.target({ width, height, format: "rgba32f", filter: "nearest" });
  const live = table(POINTS, STRANDS);
  let strings = table(STRANDS, 1);
  let stringsNext = table(STRANDS, 1);
  const settle = () => {
    for (const target of [strings, stringsNext]) {
      // Plucked long ago: at rest.
      gpu.draw(target, STRANDS, 1);
      gl.clearColor(0.5, 0, -100, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  };
  settle();
  const forms: { points: Texture; traits: Texture }[] = [];
  const starField = createInstances(gpu, blank, STAR_STRIDE, stars);
  const marks = createInstances(gpu, blank, MARK_STRIDE, MAX_MARKS);

  const watch = gpu.stopwatch();
  let frames = 0;
  let width = 0;
  let height = 0;
  let outWidth = 0;
  let outHeight = 0;
  let cssW = 1;
  let cssH = 1;
  let full = true;
  let scene: Target | null = null;

  const view = (program: Program, look: SilkLook) => {
    program.use();
    gl.uniform4f(program.at("uView"), cssW, cssH, width / cssW, look.t);
    gl.uniform4f(program.at("uPage"), look.scroll, look.end, look.pool, look.shore);
    gl.uniform4f(program.at("uAisle"), look.column[0], look.column[1], look.gutter, 0);
    gl.uniform4f(program.at("uForm"), look.a, look.b, look.between, 0);
    gl.uniform2fv(program.at("uSheet"), look.sheet);
  };
  const triangle = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  const drawBlend = (look: SilkLook) => {
    view(pBlend, look);
    gpu.bind(pBlend, { uA: forms[look.a].points, uB: forms[look.b].points });
    gl.uniform2fv(pBlend.at("uHome"), look.homes);
    for (const [name, value] of [["uTurn", look.turn], ["uLoose", look.loose], ["uWoven", look.woven], ["uTwist", look.twist], ["uKoi", look.koi], ["uGather", look.gather]] as const) {
      gl.uniform4fv(pBlend.at(name), value);
    }
    gpu.draw(live, POINTS, STRANDS);
    triangle();
  };

  const drawStrings = (look: SilkLook) => {
    if (!look.touch || !pStrings) return;
    view(pStrings, look);
    gpu.bind(pStrings, { uStrings: strings, uLive: live });
    gl.uniform4fv(pStrings.at("uPluck"), look.touch.path);
    gl.uniform2f(pStrings.at("uTouch"), look.touch.reach, look.touch.force);
    gpu.draw(stringsNext, STRANDS, 1);
    triangle();
    [strings, stringsNext] = [stringsNext, strings];
  };

  /** How much of the silk's mirror image the water shows. */
  const mirrored = ({ a, between }: SilkLook) => (a === 0 ? 1 : a === 1 ? 1 - between : a === 5 ? between : 0);

  const drawLines = (look: SilkLook, mirror: number) => {
    // The water blurs its picture, so every fourth strand is enough for it.
    const stride = mirror > 0 ? 4 : full ? 1 : 2;
    const skip = Math.min(stride, 2);
    gl.uniform4f(pLine.at("uDraw"), stride, skip, mirror > 0 ? 1 : 0, mirror);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (Math.ceil((POINTS - 1) / skip) + 1) * 2, STRANDS / stride);
  };

  const drawWhale = (look: SilkLook) => {
    const { whale } = look;
    if (!whale || !pWhale) return;
    view(pWhale, look);
    gpu.bind(pWhale, { uBody: body });
    gl.uniform4fv(pWhale.at("uSpine"), whale.spine);
    gl.uniform4f(pWhale.at("uWhale"), WHALE_PX, whale.light, whale.beat, whale.fins);
    const stride = full ? 1 : 2;
    gl.uniform2f(pWhale.at("uDraw"), stride, stride);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (Math.ceil((WHALE_POINTS - 1) / stride) + 1) * 2, WHALE_STRANDS / stride);
  };

  const drawScene = (look: SilkLook) => {
    if (!scene) return;
    gpu.draw(scene, width, height);
    view(pSky, look);
    gpu.bind(pSky, { uSky: sky });
    gl.uniform4fv(pSky.at("uNight"), look.night);
    gl.uniform3fv(pSky.at("uTint"), look.tint);
    gl.uniform4fv(pSky.at("uMoon"), look.moon);
    gl.uniform4fv(pSky.at("uRings"), look.rings);
    gl.uniform4fv(pSky.at("uFalls"), look.falls);
    gl.uniform3fv(pSky.at("uFallLight"), look.fallLight);
    triangle();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    view(pStar, look);
    gl.uniform4fv(pStar.at("uNight"), look.night);
    starField.draw(0, stars.length / STAR_STRIDE);
    drawWhale(look);
    if (look.markCount > 0) {
      view(pMark, look);
      marks.fill(look.marks, look.markCount);
      marks.draw(0, look.markCount);
    }
    view(pLine, look);
    gpu.bind(pLine, { uLive: live, uStrings: strings, uTraitsA: forms[look.a].traits, uTraitsB: forms[look.b].traits });
    gl.uniform4fv(pLine.at("uShine"), look.shine);
    const mirror = full ? mirrored(look) : 0;
    if (mirror > 0.01) drawLines(look, mirror);
    drawLines(look, 0);
    view(pDust, look);
    gpu.bind(pDust, { uLive: live });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, DUST);
    gl.disable(gl.BLEND);
  };

  const drawFinish = (look: SilkLook) => {
    if (!scene) return;
    view(pFinish, look);
    gpu.bind(pFinish, { uScene: scene, uBloom: bloom.levels[0] ?? scene });
    gl.uniform1f(pFinish.at("uBloomGain"), bloom.levels.length > 0 ? 0.16 : 0);
    gl.uniform4fv(pFinish.at("uWords"), look.words);
    gpu.draw(null, outWidth, outHeight);
    triangle();
  };

  return {
    settle,

    setForm(index, { points, traits }) {
      const old = forms[index];
      const place = old ?? {
        points: gpu.texture({ width: POINTS, height: STRANDS, format: "rgba32f", filter: "nearest" }),
        traits: gpu.texture({ width: STRANDS, height: 1, format: "rgba32f", filter: "nearest" }),
      };
      gl.bindTexture(gl.TEXTURE_2D, place.points.id);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, POINTS, STRANDS, gl.RGBA, gl.FLOAT, points);
      gl.bindTexture(gl.TEXTURE_2D, place.traits.id);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, STRANDS, 1, gl.RGBA, gl.FLOAT, traits);
      forms[index] = place;
    },

    resize(nextWidth, nextHeight, cssWidth, cssHeight, quality) {
      full = quality.tier === "full";
      outWidth = nextWidth;
      outHeight = nextHeight;
      cssW = cssWidth;
      cssH = cssHeight;
      width = Math.max(2, Math.round(nextWidth * quality.scale));
      height = Math.max(2, Math.round(nextHeight * quality.scale));
      if (scene) gpu.free(scene);
      scene = gpu.target({ width, height, format: "rgba16f" });
      bloom.resize(width, height, full);
    },

    render(look) {
      if (!scene) return;
      // A form that is not needed at this moment may still be on its way; the other one stands in for it.
      const [first, second] = [forms[look.a] ? 0 : 1, forms[look.b] ? 1 : 0];
      const pair = [look.a, look.b] as const;
      const ready = { ...look, a: pair[first], b: pair[second], homes: [look.homes[first], look.homes[second]] as const };
      if (!forms[ready.a]) return;
      const timed = frames++ % TIMED_EVERY === 0;
      if (timed) watch?.start();
      gl.bindVertexArray(blank);
      gl.disable(gl.BLEND);
      drawBlend(ready);
      drawStrings(ready);
      drawScene(ready);
      bloom.render(scene, 0.06, 0.7);
      drawFinish(ready);
      if (timed) watch?.stop();
    },

    gpuMs: () => watch?.read() ?? null,
    dispose: () => gpu.dispose(),
  };
}
