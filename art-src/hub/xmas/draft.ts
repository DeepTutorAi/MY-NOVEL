// The town's real engine on a bare canvas with a clock that the preview tool sets.
import { createGpu } from "../../../src/scripts/hub/voyage/gl-core";
import { loadArt } from "../../../src/scripts/hub/voyage/town/art";
// @ts-expect-error made by look.mjs: only the places asked for
import { PLACE_CODE } from "places-to-show";
import type { PlaceKey } from "../../../src/scripts/hub/voyage/town/town-core";
import { createTownRenderer } from "../../../src/scripts/hub/voyage/town/town-renderer";

const none = new AbortController().signal;
export async function start(canvas: HTMLCanvasElement, base: string, ratio: number, places: PlaceKey[]) {
  const gpu = createGpu(canvas);
  if (!gpu) throw new Error("no webgl2");
  const town = await createTownRenderer(gpu, await loadArt(`${base}common.bin`, none));
  town.resize(canvas.width, canvas.height, ratio);
  for (const key of places) {
    const code = PLACE_CODE[key];
    if (!code) throw new Error(`place "${key}" has no module`);
    const [{ place }, art] = await Promise.all([code(), loadArt(`${base}${key}.bin`, none)]);
    await town.open(key, place, art);
  }
  return {
    grid: town.grid,
    bytes: () => gpu.bytes,
    draw(ms: number, place: PlaceKey, from?: PlaceKey, mix = 1) {
      town.draw(ms, { place, over: from ? { place: from, mix } : null }, { x: 0, y: 0 });
    },
  };
}
