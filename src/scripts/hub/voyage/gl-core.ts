// Thin WebGL2 layer for voyage scenes: programs that link in the background, textures, render
// targets and one place that owns every GPU object, so a scene frees all of them with dispose().

const COMPLETION_STATUS_KHR = 0x91b1;
const LINK_POLL_MS = 30;

export interface Program {
  readonly id: WebGLProgram;
  use(): void;
  /** Uniform location; unknown names give null, which GL ignores. */
  at(name: string): WebGLUniformLocation | null;
}

export interface Texture {
  readonly id: WebGLTexture;
  readonly target: GLenum;
  readonly width: number;
  readonly height: number;
  /** Bytes of the picture on the GPU, mipmaps included. */
  readonly bytes: number;
}

export interface Target extends Texture {
  readonly framebuffer: WebGLFramebuffer;
  readonly depth: WebGLRenderbuffer | null;
}

/** Times the GPU's own work on a stretch of draw calls, one measurement at a time. */
export interface Stopwatch {
  start(): void;
  stop(): void;
  /** Milliseconds of the last finished measurement, once; null while there is none. */
  read(): number | null;
}

export interface TextureSpec {
  width: number;
  height: number;
  /** Array layers; omitted for a plain 2D texture. */
  layers?: number;
  format: TexelFormat;
  mips?: boolean;
  /** Mip levels to keep, for pictures that are never drawn much smaller than they are. */
  levels?: number;
  wrap?: "clamp" | "repeat";
  filter?: "linear" | "nearest";
}

export type TexelFormat = "rgba8" | "rgba16f" | "rgba32f" | "r11g11b10f" | "r16f" | "r8";

const TEXEL_BYTES: Record<TexelFormat, number> = { rgba8: 4, rgba16f: 8, rgba32f: 16, r11g11b10f: 4, r16f: 2, r8: 1 };

export interface Gpu {
  readonly gl: WebGL2RenderingContext;
  /** Resolves when the program is linked; rejects with the compiler's log. */
  program(vertex: string, fragment: string): Promise<Program>;
  texture(spec: TextureSpec): Texture;
  /** A texture to draw into; `depth` gives it a depth buffer. */
  target(spec: TextureSpec, depth?: boolean): Target;
  buffer(data: ArrayBufferView, usage?: GLenum): WebGLBuffer;
  /** Indices of the vertex array that is bound now. */
  indices(data: Uint16Array): WebGLBuffer;
  vertexArray(): WebGLVertexArrayObject;
  free(...items: (Texture | Target)[]): void;
  /** Binds textures to consecutive units and sets their sampler uniforms. */
  bind(program: Program, textures: Record<string, Texture>): void;
  draw(target: Target | null, width: number, height: number): void;
  /** Null where the browser does not offer GPU timing. */
  stopwatch(): Stopwatch | null;
  /** Bytes of live textures, targets and their depth buffers. */
  readonly bytes: number;
  dispose(): void;
}

function texelLayout(gl: WebGL2RenderingContext, format: TexelFormat): [internal: GLenum, format: GLenum, type: GLenum] {
  switch (format) {
    case "rgba8":
      return [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
    case "rgba16f":
      return [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT];
    case "rgba32f":
      return [gl.RGBA32F, gl.RGBA, gl.FLOAT];
    case "r11g11b10f":
      return [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT];
    case "r16f":
      return [gl.R16F, gl.RED, gl.FLOAT];
    case "r8":
      return [gl.R8, gl.RED, gl.UNSIGNED_BYTE];
  }
}

/** Lets the page breathe between two heavy uploads. A timer, because a hidden tab has no frames to wait for. */
export const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

export const mipCount = (width: number, height: number) => Math.floor(Math.log2(Math.max(width, height))) + 1;

export function textureBytes(spec: TextureSpec): number {
  const base = spec.width * spec.height * (spec.layers ?? 1) * TEXEL_BYTES[spec.format];
  if (spec.levels) return Math.round((base * 4 * (1 - 0.25 ** spec.levels)) / 3);
  return Math.round(spec.mips ? (base * 4) / 3 : base);
}

/** Null when the browser has no WebGL2 or cannot render to float targets, which the scenes need. */
export function createGpu(canvas: HTMLCanvasElement): Gpu | null {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  if (!gl.getExtension("EXT_color_buffer_float")) {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return null;
  }
  const parallel = gl.getExtension("KHR_parallel_shader_compile") !== null;
  const textures = new Map<WebGLTexture, number>();
  const framebuffers = new Set<WebGLFramebuffer>();
  const depths = new Set<WebGLRenderbuffer>();
  const programs = new Set<WebGLProgram>();
  const buffers = new Set<WebGLBuffer>();
  const arrays = new Set<WebGLVertexArrayObject>();
  const polls = new Set<number>();
  let bytes = 0;
  let disposed = false;

  const texture = (spec: TextureSpec): Texture => {
    const id = gl.createTexture();
    const target = spec.layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
    const [internal] = texelLayout(gl, spec.format);
    const levels = spec.levels ?? (spec.mips ? mipCount(spec.width, spec.height) : 1);
    gl.bindTexture(target, id);
    if (spec.layers) gl.texStorage3D(target, levels, internal, spec.width, spec.height, spec.layers);
    else gl.texStorage2D(target, levels, internal, spec.width, spec.height);
    const nearest = spec.filter === "nearest";
    const wrap = spec.wrap === "repeat" ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, nearest ? gl.NEAREST : levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    const size = textureBytes(spec);
    textures.set(id, size);
    bytes += size;
    return { id, target, width: spec.width, height: spec.height, bytes: size };
  };

  return {
    gl,

    program(vertex, fragment) {
      const program = gl.createProgram();
      programs.add(program);
      const shaders = ([
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ] as const).map(([type, source]) => {
        const shader = gl.createShader(type) as WebGLShader;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        return shader;
      });
      gl.linkProgram(program);
      return new Promise((resolve, reject) => {
        const check = () => {
          if (disposed) return reject(new Error("The scene was closed while its programs were linking."));
          if (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, COMPLETION_STATUS_KHR)) {
            const timer = window.setTimeout(() => {
              polls.delete(timer);
              check();
            }, LINK_POLL_MS);
            polls.add(timer);
            return;
          }
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            const log = shaders.map((shader) => gl.getShaderInfoLog(shader)).join("\n");
            return reject(new Error(`Voyage shader failed: ${gl.getProgramInfoLog(program)}\n${log}`));
          }
          for (const shader of shaders) gl.deleteShader(shader);
          const locations = new Map<string, WebGLUniformLocation | null>();
          resolve({
            id: program,
            use: () => gl.useProgram(program),
            at(name) {
              let location = locations.get(name);
              if (location === undefined) {
                location = gl.getUniformLocation(program, name);
                locations.set(name, location);
              }
              return location;
            },
          });
        };
        check();
      });
    },

    texture,

    target(spec, withDepth = false) {
      const base = texture(spec);
      const framebuffer = gl.createFramebuffer();
      framebuffers.add(framebuffer);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, base.id, 0);
      let depth: WebGLRenderbuffer | null = null;
      if (withDepth) {
        depth = gl.createRenderbuffer();
        depths.add(depth);
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, spec.width, spec.height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
        const size = spec.width * spec.height * 4;
        textures.set(base.id, base.bytes + size);
        bytes += size;
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      return { ...base, framebuffer, depth };
    },

    buffer(data, usage = gl.STATIC_DRAW) {
      const buffer = gl.createBuffer();
      buffers.add(buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      return buffer;
    },

    indices(data) {
      const buffer = gl.createBuffer();
      buffers.add(buffer);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return buffer;
    },

    vertexArray() {
      const array = gl.createVertexArray();
      arrays.add(array);
      return array;
    },

    free(...items) {
      for (const item of items) {
        bytes -= textures.get(item.id) ?? 0;
        textures.delete(item.id);
        gl.deleteTexture(item.id);
        if ("framebuffer" in item) {
          framebuffers.delete(item.framebuffer);
          gl.deleteFramebuffer(item.framebuffer);
          if (item.depth) {
            depths.delete(item.depth);
            gl.deleteRenderbuffer(item.depth);
          }
        }
      }
    },

    bind(program, named) {
      Object.entries(named).forEach(([name, item], unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(item.target, item.id);
        gl.uniform1i(program.at(name), unit);
      });
    },

    draw(target, width, height) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null);
      gl.viewport(0, 0, width, height);
    },

    stopwatch() {
      const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      if (!timer) return null;
      let query: WebGLQuery | null = null;
      let running = false;
      return {
        start() {
          if (query) return;
          query = gl.createQuery();
          gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
          running = true;
        },
        stop() {
          if (running) gl.endQuery(timer.TIME_ELAPSED_EXT);
          running = false;
        },
        read() {
          if (!query || running || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return null;
          const broken = gl.getParameter(timer.GPU_DISJOINT_EXT);
          const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
          gl.deleteQuery(query);
          query = null;
          return broken ? null : ms;
        },
      };
    },

    get bytes() {
      return bytes;
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      for (const timer of polls) clearTimeout(timer);
      for (const id of textures.keys()) gl.deleteTexture(id);
      for (const id of framebuffers) gl.deleteFramebuffer(id);
      for (const id of depths) gl.deleteRenderbuffer(id);
      for (const id of programs) gl.deleteProgram(id);
      for (const id of buffers) gl.deleteBuffer(id);
      for (const id of arrays) gl.deleteVertexArray(id);
      bytes = 0;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
