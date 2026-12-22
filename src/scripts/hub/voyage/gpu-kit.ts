// Parts every GPU scene draws with: the bloom pyramid, instanced quads, smooth-edged targets, and a canvas
// that lies on the page. Built on gl-core; a scene owns what it makes and the Gpu frees it.

import type { Gpu, Program, Target, Texture } from "./gl-core";
import bright from "./shaders/bright.frag.glsl?raw";
import screen from "./shaders/screen.vert.glsl?raw";
import spread from "./shaders/spread.frag.glsl?raw";

export const BLOOM_LEVELS = 5;

/** Light that spills over from what is bright: `levels[0]` holds the finished glow at half the scene's size. */
export interface Bloom {
  readonly levels: readonly Target[];
  /** New sizes for a scene target; no levels at all when `on` is false. */
  resize(width: number, height: number, on: boolean): void;
  /** `floor` is the light below which a thing is a surface, not a source; `gain` how far the glow carries. */
  render(scene: Texture, floor: number, gain: number): void;
}

/** Whole-screen passes draw one triangle and need a vertex array without attributes bound: `blank`. */
export async function createBloom(gpu: Gpu, blank: WebGLVertexArrayObject): Promise<Bloom> {
  const { gl } = gpu;
  const [pBright, pSpread] = await Promise.all([gpu.program(screen, bright), gpu.program(screen, spread)]);
  let levels: Target[] = [];
  const pass = (program: Program, source: Texture, target: Target) => {
    gpu.bind(program, { uSource: source });
    gl.uniform2f(program.at("uTexel"), 1 / source.width, 1 / source.height);
    gpu.draw(target, target.width, target.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return {
    get levels() {
      return levels;
    },
    resize(width, height, on) {
      gpu.free(...levels);
      levels = [];
      for (let i = 1; on && i <= BLOOM_LEVELS; i += 1) {
        levels.push(gpu.target({ width: Math.max(1, width >> i), height: Math.max(1, height >> i), format: "r11g11b10f" }));
      }
    },
    render(scene, floor, gain) {
      if (levels.length === 0) return;
      gl.bindVertexArray(blank);
      gl.disable(gl.BLEND);
      pBright.use();
      let source = scene;
      for (const [i, level] of levels.entries()) {
        gl.uniform1f(pBright.at("uFloor"), i === 0 ? floor : 0);
        pass(pBright, source, level);
        source = level;
      }
      pSpread.use();
      gl.uniform1f(pSpread.at("uGain"), gain);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = levels.length - 1; i > 0; i -= 1) pass(pSpread, levels[i], levels[i - 1]);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.BLEND);
    },
  };
}

export interface Instances {
  /** Overwrites the first `count` entries. */
  fill(data: Float32Array, count: number): void;
  /** Replaces everything, at any length. */
  reset(data: Float32Array): void;
  /** Draws `count` quads (four corners by gl_VertexID, as a strip) from entry `first` on. */
  draw(first: number, count: number): void;
}

/** Instanced quads whose entries hold `floats` numbers, four to an attribute from location 0. */
export function createInstances(gpu: Gpu, blank: WebGLVertexArrayObject, floats: number, data: Float32Array | number): Instances {
  const { gl } = gpu;
  const array = gpu.vertexArray();
  const buffer = gpu.buffer(typeof data === "number" ? new Float32Array(data * floats) : data, gl.DYNAMIC_DRAW);
  gl.bindVertexArray(array);
  for (let i = 0; i < floats / 4; i += 1) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(blank);
  return {
    fill(next, count) {
      if (count <= 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, next, 0, count * floats);
    },
    reset(next) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, next, gl.STATIC_DRAW);
    },
    draw(first, count) {
      if (count <= 0) return;
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      // WebGL2 has no base instance, so the attributes point at the first entry to draw.
      for (let i = 0; i < floats / 4; i += 1) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, floats * 4, (first * floats + i * 4) * 4);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.bindVertexArray(blank);
    },
  };
}

/** A target with several samples per pixel and depth, for real geometry, and the plain texture it ends up in. */
export interface SmoothTarget {
  readonly flat: Target;
  /** Binds and clears it; draw with depth test as usual. */
  begin(): void;
  /** Resolves the samples into `flat`. */
  end(): void;
  dispose(): void;
}

export function createSmoothTarget(gpu: Gpu, width: number, height: number, samples = 4, format: "rgba16f" | "r11g11b10f" = "rgba16f"): SmoothTarget {
  const { gl } = gpu;
  const flat = gpu.target({ width, height, format });
  const color = format === "rgba16f" ? gl.RGBA16F : gl.R11F_G11F_B10F;
  const count = Math.min(samples, (gl.getInternalformatParameter(gl.RENDERBUFFER, color, gl.SAMPLES) as Int32Array | null)?.[0] ?? 0);
  const smooth = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
  const buffers = [color, gl.DEPTH_COMPONENT24].map((storage, i) => {
    const buffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, count, storage, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, i === 0 ? gl.COLOR_ATTACHMENT0 : gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, buffer);
    return buffer;
  });
  return {
    flat,
    begin() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
      gl.viewport(0, 0, width, height);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    },
    end() {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat.framebuffer);
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    },
    dispose() {
      gpu.free(flat);
      gl.deleteFramebuffer(smooth);
      for (const buffer of buffers) gl.deleteRenderbuffer(buffer);
    },
  };
}
