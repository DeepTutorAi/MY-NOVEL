// The rooms' own engine on a blank page, for look.mjs: any place on the way, at any size, with any eye.
import { createGpu } from "../../../src/scripts/hub/voyage/gl-core";
import { BIT_STRIDE, createAir, MAX_BITS } from "../../../src/scripts/hub/voyage/rooms-air";
import { candleAt, flicker, lampAt, roomAt, ROOMS, SEASONS, viewAt, type View } from "../../../src/scripts/hub/voyage/rooms-core";
import { createRoomsRenderer, LAMPS, RINGS } from "../../../src/scripts/hub/voyage/rooms-renderer";

export interface Pose {
  /** Metres along the way, and size of the picture in css pixels. */
  z: number;
  w: number;
  h: number;
  /** Pixels a metre covers at one metre; left out, as on the page. */
  focal?: number;
  /** Metres the eye stands to the right, and where it looks: to the right and up, per metre ahead. */
  x?: number;
  turn?: [number, number];
  /** The candle, in shares of the picture. */
  candle?: [number, number];
  /** Middle of the top bar, for the height of the beam. */
  bar?: number;
  /** Middle of the strip that shows the mountain, in shares of the height. */
  ground?: number;
  t?: number;
  dawn?: number;
  cranes?: number;
}

const load = async (url: string) => createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });

export async function start(canvas: HTMLCanvasElement, base: string) {
  const gpu = createGpu(canvas);
  if (!gpu) throw new Error("no WebGL2");
  const renderer = await createRoomsRenderer(gpu, await load(`${base}pieces.avif`));
  for (let room = 0; room < ROOMS; room += 1) await renderer.addRoom(room, await Promise.all(["left", "end", "right", "rise"].map((part) => load(`${base}${SEASONS[room]}-${part}.avif`))));
  renderer.addLand(await load(`${base}fuji.avif`));
  let seed = 7;
  const air = createAir(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const bits = new Float32Array(MAX_BITS * BIT_STRIDE);
  return {
    bytes: () => gpu.bytes,
    /** Draws one picture; the canvas is `dpr` times its size in css pixels. */
    draw(pose: Pose, dpr: number) {
      const { w, h, z, t = 40, candle = [0.68, 0.42], bar = 78 } = pose;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      renderer.resize(canvas.width, canvas.height, 1, true);
      const view: View = viewAt(z, { w, h, range: 1000, mid: 0, ground: 1000 + h * (pose.ground ?? 0.62), bar }, { x: 0, y: 0 });
      if (pose.focal) view.focal = pose.focal;
      if (pose.turn) view.turn = pose.turn;
      view.eye[0] = pose.x ?? 0;
      const lamps = new Float32Array(4 * LAMPS);
      for (let i = 0; i < LAMPS; i += 1) {
        const room = roomAt(z) + (i >> 1);
        lamps.set([...lampAt(Math.min(room, ROOMS - 1), i % 2 === 0 ? -1 : 1), room < ROOMS ? flicker(t, i) : 0], i * 4);
      }
      const bitCount = air.write(bits, { t, z, eye: view.eye, drift: 0, wind: 0, read: 0.6, cranes: pose.cranes ?? -1 });
      renderer.render({ t, view, candle: candleAt(view, candle[0] * w, candle[1] * h), lamps, accent: [1, 0.72, 0.38], accentShare: 0, rings: new Float32Array(4 * RINGS), ringLight: new Float32Array(RINGS), bits, bitCount, dawn: pose.dawn ?? 0 });
    },
  };
}
