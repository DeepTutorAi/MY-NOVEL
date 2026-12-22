// Plates of a voyage scene: the manifest and the pictures, decoded off the main thread. The
// channels hold light, so nothing may convert or premultiply them on the way in.

import { PLATES, type PlateInfo, type PlateSet } from "./canal-core";

export interface LoadedPlates {
  set: PlateSet;
  /** In PLATES order. */
  images: ImageBitmap[];
}

const isPoint = (value: unknown) => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);

/** Checks a manifest entry by entry; a broken one names what is wrong. */
export function readManifest(json: unknown): PlateSet {
  const record = json as Record<string, unknown>;
  if (record?.encoding !== "sqrt") throw new Error("plates.json: encoding must be sqrt");
  for (const name of PLATES) {
    const entry = record[name] as Partial<PlateInfo> | undefined;
    const sized = [entry?.w, entry?.h].every((value) => Number.isFinite(value) && (value as number) > 0);
    if (!entry || typeof entry.file !== "string" || !sized || !Number.isFinite(entry.ground) || !entry.points?.every(isPoint)) {
      throw new Error(`plates.json: ${name} is missing or incomplete`);
    }
  }
  const set = record as unknown as PlateSet;
  if (set.bow.points.length === 0) throw new Error("plates.json: bow needs its flame as the first point");
  return set;
}

async function get(url: string, signal: AbortSignal): Promise<Response> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

export const loadManifest = async (url: string, signal: AbortSignal): Promise<unknown> => (await get(url, signal)).json();

/** Fetches and decodes pictures that hold data; all of them, or none. */
export async function loadImages(urls: readonly string[], signal: AbortSignal): Promise<ImageBitmap[]> {
  const settled = await Promise.allSettled(
    urls.map(async (url) => createImageBitmap(await (await get(url, signal)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" })),
  );
  const failed = settled.find((result) => result.status === "rejected");
  const images = settled.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
  if (failed || signal.aborted) {
    for (const image of images) image.close();
    throw failed?.status === "rejected" ? failed.reason : signal.reason;
  }
  return images;
}

export async function loadPlates(base: string, signal: AbortSignal): Promise<LoadedPlates> {
  const set = readManifest(await loadManifest(`${base}plates.json`, signal));
  return { set, images: await loadImages(PLATES.map((name) => base + set[name].file), signal) };
}
