// The art files of the December town: one for what all places share, one for each place. A file is gzip data: the length
// of a JSON head (4 bytes, little endian), the head, then the pictures as plain bytes, one channel after another.

/** Rectangle in the sheet and the point in it that stands on the ground. */
export type Frame = readonly [x: number, y: number, w: number, h: number, ax: number, ay: number];
export interface Pose {
  fps: number;
  s?: readonly Frame[];
  m?: readonly Frame[];
}
export type Poses = Record<string, Pose>;

export interface Pixels {
  w: number;
  h: number;
  /** Bytes per pixel. */
  channels: number;
  layers: number;
  data: Uint8Array;
}

export interface Art {
  pictures: Record<string, Pixels>;
  /** Everything in the head besides the pictures. */
  data: Record<string, unknown>;
}

interface Head {
  /** name -> width, height, channels, layers, first byte */
  pictures: Record<string, [w: number, h: number, channels: number, layers: number, at: number]>;
  data: Record<string, unknown>;
}

async function inflate(body: ArrayBuffer): Promise<ArrayBuffer> {
  const start = new Uint8Array(body, 0, 2);
  // Some servers unpack the file on the way.
  if (start[0] !== 0x1f || start[1] !== 0x8b) return body;
  const stream = new Blob([body]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).arrayBuffer();
}

/** Channels lie one after another in the file, because they pack better that way. */
function weave(flat: Uint8Array, channels: number): Uint8Array {
  if (channels === 1) return flat.slice();
  const wide = channels === 3 ? 4 : channels;
  const size = flat.length / channels;
  const out = new Uint8Array(size * wide);
  for (let c = 0; c < channels; c++) for (let i = 0, from = c * size; i < size; i++) out[i * wide + c] = flat[from + i];
  return out;
}

export async function loadArt(url: string, signal: AbortSignal): Promise<Art> {
  const answer = await fetch(url, { signal });
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  const file = await inflate(await answer.arrayBuffer());
  const size = new DataView(file).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as Head;
  const pictures: Record<string, Pixels> = {};
  for (const [name, [w, h, channels, layers, at]] of Object.entries(head.pictures)) {
    const one = w * h * channels;
    const wide = channels === 3 ? 4 : channels;
    const data = new Uint8Array(w * h * wide * layers);
    for (let n = 0; n < layers; n++) data.set(weave(new Uint8Array(file, 4 + size + at + n * one, one), channels), n * w * h * wide);
    pictures[name] = { w, h, channels: wide, layers, data };
  }
  return { pictures, data: head.data };
}
