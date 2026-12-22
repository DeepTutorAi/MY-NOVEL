// The Blender renders of the glass city: a list of pieces with their size in metres and two pictures each,
// one with three shares of outside light and coverage, one with the light of their own lamps.

export interface PlateInfo {
  /** Pictures in the theme's folder; clouds have no lamps. */
  shares: string;
  own: string | null;
  /** Size of the picture in metres (clouds: width 1), and how much of it lies below the piece's foot. */
  w: number;
  h: number;
  below: number;
}

export const PLATES = ["plain", "tall-a", "tall-b", "roll-a", "roll-b", "veil", "glasshouse", "tree-a", "tree-b", "hizumi", "ruin", "bridge", "capsule"] as const;
export type PlateName = (typeof PLATES)[number];
export type PlateSet = Readonly<Record<PlateName, PlateInfo>>;

const FILE = /^[a-z0-9-]+\.avif$/;
const size = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0 && v < 1e4;

/** Checks the list read from the site; throws where it does not hold. */
export function readPlates(value: unknown): PlateSet {
  if (typeof value !== "object" || value === null) throw new Error("The list of plates is not an object.");
  const entries = PLATES.map((name) => {
    const row = (value as Record<string, unknown>)[name];
    if (typeof row !== "object" || row === null) throw new Error(`The list of plates lacks ${name}.`);
    const { shares, own, w, h, below } = row as Record<string, unknown>;
    const named = typeof shares === "string" && FILE.test(shares) && (own === null || (typeof own === "string" && FILE.test(own)));
    if (!named || !size(w) || !size(h) || typeof below !== "number" || !(below >= 0) || !(below < 1)) throw new Error(`The plate ${name} is described wrongly.`);
    return [name, { shares, own, w, h, below }] as const;
  });
  return Object.fromEntries(entries) as unknown as PlateSet;
}

export async function loadPlateSet(base: string, signal: AbortSignal): Promise<PlateSet> {
  const response = await fetch(`${base}plates.json`, { signal });
  if (!response.ok) throw new Error(`plates.json: ${response.status}`);
  return readPlates(await response.json());
}

/** One picture, bottom row first and with its colour as stored. */
export async function loadPicture(url: string, signal: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return createImageBitmap(await response.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
}
