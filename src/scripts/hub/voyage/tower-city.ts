// Plan of the glass city and the mesh of its towers (pure). x to the right, y up, the reader looks along
// -z; metres. Every wall carries distances along its facade, so the shader can tell each window apart.

import { createRng } from "../../_shared/scene-runtime";
import type { Rgb } from "./tower-day";

const CITY_SEED = 2061;
/** The author's picture, in which the hero towers were placed: its middle and its focal length, in px. */
const PICTURE_MIDDLE = 960;
const PICTURE_FOCAL = 1660;
const STOREY_M = 3.9;

/** 0 fins and setbacks, 1 smooth and tapering, 2 stepped terraces, 3 finished floors under a building site, 4 the two broad towers whose windows draw. */
type TowerStyle = 0 | 1 | 2 | 3 | 4;

export interface Tower {
  x: number;
  /** Distance ahead of the reader. */
  z: number;
  w: number;
  d: number;
  h: number;
  turn: number;
  style: TowerStyle;
  seed: number;
  mast: number;
  /** Close enough for a round outline. */
  fine: boolean;
}

/** A tower given by its place in the author's picture. */
const seen = (px: number, z: number, w: number, h: number, style: TowerStyle, seed: number, turn = 0, mast = 0, d = w): Tower => ({
  x: ((px - PICTURE_MIDDLE) / PICTURE_FOCAL) * z,
  z,
  w,
  d,
  h,
  turn,
  style,
  seed,
  mast,
  fine: true,
});

const SITES = [seen(612, 760, 45, 330, 3, 0.2, 0, 0, 24), seen(1310, 760, 40.5, 330, 3, 0.62)] as const;
export const SCREENS = [seen(118, 960, 78, 1206, 4, 0.33, 0.12, 70), seen(1802, 960, 78, 1240, 4, 0.71, -0.12, 60)] as const;
export const BRIDGE_Z = 262;
const HEROES: readonly Tower[] = [
  // The two that hold the bridge.
  seen(300, BRIDGE_Z, 20, 452, 0, 0.2, 0.12),
  seen(1620, BRIDGE_Z, 20, 476, 0, 0.48, -0.12),
  ...SITES,
  ...SCREENS,
  // Those that reach through the clouds further off.
  seen(470, 1650, 42, 1040, 2, 0.55, 0.2, 40),
  seen(1192, 2100, 50, 1176, 1, 0.36, 0.1, 110),
  seen(1452, 1500, 46, 1030, 0, 0.27, 0.35, 50),
  seen(-40, 1500, 62, 1160, 1, 0.13, 0.4, 60),
  seen(1990, 1380, 58, 1120, 0, 0.91, -0.3, 60),
];

const TOWERS_MAX = 440;
/** Beyond this share of the window's half the gutters begin, where the sky stays free over the roofs. */
const GUTTER = 0.68;

export function planCity(seed = CITY_SEED): Tower[] {
  const rng = createRng(seed);
  const out: Tower[] = [...HEROES];
  const free = (x: number, z: number, r: number) => out.every((t) => Math.hypot(t.x - x, t.z - z) > (t.w + r) * 0.72 + 8);
  for (let i = 0; i < 9000 && out.length < TOWERS_MAX; i += 1) {
    const z = 330 + 4600 * rng() ** 1.3;
    const px = (rng() - 0.5) * 2560 * (1 + 120 / z);
    const x = (px / PICTURE_FOCAL) * z;
    const off = Math.abs(px) / PICTURE_MIDDLE;
    // The middle stays open: water and gardens first, the skyline beyond.
    if (z < 1300 - 850 * Math.min(1, off * 1.1)) continue;
    const w = 24 + 26 * rng();
    if (!free(x, z, w)) continue;
    const tall = rng() ** 3;
    const side = Math.max(0, off - 0.35);
    const h = 52 + 70 * rng() + (z < 1100 ? 260 * side : 90 * side) + (150 + 210 * off) * tall + (z > 2400 ? 50 : 0);
    if (off > GUTTER && h > 0.17 * z) continue;
    out.push({ x, z, w, d: w * (0.7 + 0.6 * rng()), h, turn: (rng() - 0.5) * 1.1, style: Math.floor(rng() * 3) as TowerStyle, seed: rng(), mast: rng() < 0.2 ? 14 + 26 * rng() : 0, fine: z < 900 });
  }
  // Near ones first: what they hide is then never shaded.
  return out.sort((a, b) => a.z - b.z);
}

/** An outline ring: its height and its size against the foot. */
interface Ring {
  y: number;
  s: number;
}

/** Outline from foot to top; two rings at one height make a terrace. */
function profileOf(tower: Tower): Ring[] {
  const { h, style } = tower;
  if (style === 3) return [{ y: 0, s: 1 }, { y: h, s: 1 }];
  const rng = createRng(Math.floor(tower.seed * 1e6));
  if (style === 1 || style === 4) {
    const n = tower.fine ? 14 : 7;
    const belly = style === 4 ? 0.62 : 0.28 + 0.2 * rng();
    const top = style === 4 ? 0.6 : 0.42 + 0.25 * rng();
    return Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n;
      const bend = Math.max(0, Math.cos(((u - belly) / (1 - belly)) * (Math.PI / 2))) ** 0.8;
      return { y: u * h, s: u < belly ? 0.9 + 0.1 * Math.sin((u / belly) * (Math.PI / 2)) : top + (1 - top) * bend };
    });
  }
  const steps = h > 600 ? 5 : h > 200 ? 3 + Math.floor(rng() * 2) : 2;
  const out: Ring[] = [];
  let s = 1;
  let y = 0;
  for (let i = 0; i < steps; i += 1) {
    const to = i === steps - 1 ? h : h * (1 - (1 - (i + 1) / steps) ** (1.35 + 0.3 * rng()));
    out.push({ y, s }, { y: to, s: style === 0 ? s * 0.985 : s });
    y = to;
    s *= style === 0 ? 0.86 - 0.06 * rng() : 0.8 - 0.12 * rng();
  }
  return out;
}

/** Corner sharpness of the plan by style: 2 is an ellipse, higher is boxier. */
const SQUARENESS = [5, 2.1, 9, 2.2, 2.6] as const;
/** Width of one window by style, before it is fitted to the outline. */
const BAY_M = [3.2, 2.6, 3.2, 2.6, 2.9] as const;

interface Plan {
  /** Corners and outward normals in the tower's own frame, before turning. */
  corners: [number, number][];
  normals: [number, number][];
  /** Distance round the plan at each corner, one more than there are corners. */
  round: number[];
  bay: number;
}

function planOf(t: Tower): Plan {
  const n = t.fine ? 28 : 16;
  const pow = SQUARENESS[t.style];
  const corners: [number, number][] = [];
  const normals: [number, number][] = [];
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.5) / n) * 2 * Math.PI;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const k = (Math.abs(c) ** pow + Math.abs(s) ** pow) ** (-1 / pow);
    corners.push([c * k * t.w * 0.5, s * k * t.d * 0.5]);
    const nx = (Math.sign(c) * Math.abs(c) ** (pow - 1)) / t.w;
    const nz = (Math.sign(s) * Math.abs(s) ** (pow - 1)) / t.d;
    const l = Math.hypot(nx, nz) || 1;
    normals.push([nx / l, nz / l]);
  }
  const round = [0];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % n];
    round.push(round[i] + Math.hypot(a[0] - b[0], a[1] - b[1]));
  });
  return { corners, normals, round, bay: round[n] / Math.max(1, Math.round(round[n] / BAY_M[t.style])) };
}

/** Bytes of one vertex: position and way round (4 floats), foot and top of the tier (2 x 16 bit, quarter metres), normal and kind (4 x 8 bit), tower (16 bit). */
export const VERTEX_BYTES = 28;
const WALL = 0;
const ROOF = 1;
const CROWN = 2;
const MAST = 3;

export interface CityMesh {
  vertices: ArrayBuffer;
  indices: Uint32Array;
  vertexCount: number;
}

/** Builds the mesh a few towers at a time, so that the page can breathe in between. */
export function* meshCity(towers: readonly Tower[], batch = 24): Generator<void, CityMesh> {
  let room = 60_000;
  let bytes = new ArrayBuffer(room * VERTEX_BYTES);
  let view = new DataView(bytes);
  const indices: number[] = [];
  let count = 0;

  const vertex = (x: number, y: number, z: number, u: number, foot: number, edge: number, nx: number, ny: number, nz: number, kind: number, id: number) => {
    if (count === room) {
      room = Math.ceil(room * 1.6);
      const grown = new ArrayBuffer(room * VERTEX_BYTES);
      new Uint8Array(grown).set(new Uint8Array(bytes));
      bytes = grown;
      view = new DataView(bytes);
    }
    const at = count * VERTEX_BYTES;
    view.setFloat32(at, x, true);
    view.setFloat32(at + 4, y, true);
    view.setFloat32(at + 8, z, true);
    view.setFloat32(at + 12, u, true);
    view.setUint16(at + 16, Math.min(65535, Math.max(0, Math.round(foot * 4))), true);
    view.setUint16(at + 18, Math.min(65535, Math.max(0, Math.round(edge * 4))), true);
    const l = Math.hypot(nx, ny, nz) || 1;
    view.setInt8(at + 20, Math.round((nx / l) * 127));
    view.setInt8(at + 21, Math.round((ny / l) * 127));
    view.setInt8(at + 22, Math.round((nz / l) * 127));
    view.setInt8(at + 23, kind);
    view.setUint16(at + 24, id, true);
    count += 1;
    return count - 1;
  };

  for (let id = 0; id < towers.length; id += 1) {
    if (id > 0 && id % batch === 0) yield;
    const t = towers[id];
    const { corners, normals, round } = planOf(t);
    const n = corners.length;
    const [cs, sn] = [Math.cos(t.turn), Math.sin(t.turn)];
    const wall = (lo: Ring, hi: Ring, kind: number, foot: number) => {
      const edge = (t.style === 1 || t.style === 4) && kind === WALL ? t.h : hi.y;
      const slope = ((lo.s - hi.s) * t.w * 0.5) / Math.max(1, hi.y - lo.y);
      const start = count;
      for (const ring of [lo, hi]) {
        for (let i = 0; i <= n; i += 1) {
          const [px, pz] = corners[i % n];
          const [mx, mz] = normals[i % n];
          vertex(t.x + (px * cs - pz * sn) * ring.s, ring.y, -(t.z + (px * sn + pz * cs) * ring.s), round[i], foot, edge, mx * cs - mz * sn, slope, -(mx * sn + mz * cs), kind, id);
        }
      }
      const up = n + 1;
      for (let i = start; i < start + n; i += 1) indices.push(i, i + up, i + 1, i + 1, i + up, i + up + 1);
    };
    const roof = (ring: Ring) => {
      const middle = vertex(t.x, ring.y, -t.z, 0, 0, ring.y, 0, 1, 0, ROOF, id);
      corners.forEach(([px, pz]) => vertex(t.x + (px * cs - pz * sn) * ring.s, ring.y, -(t.z + (px * sn + pz * cs) * ring.s), 0, 0, ring.y, 0, 1, 0, ROOF, id));
      for (let i = 0; i < n; i += 1) indices.push(middle, middle + 1 + i, middle + 1 + ((i + 1) % n));
    };

    const rings = profileOf(t);
    let foot = 0;
    for (let i = 0; i + 1 < rings.length; i += 1) {
      const [a, b] = [rings[i], rings[i + 1]];
      if (b.y - a.y < 0.01) {
        roof(a);
        foot = a.y;
      } else wall(a, b, WALL, foot);
    }
    const top = rings[rings.length - 1];
    roof(top);
    if (t.style === 3) continue;
    // The crown: a lantern under a thin frame, and a mast on some.
    const crown = Math.min(16, 5 + t.h * 0.02);
    wall({ y: t.h, s: top.s * 0.72 }, { y: t.h + crown, s: top.s * 0.62 }, CROWN, t.h - 30);
    roof({ y: t.h + crown, s: top.s * 0.62 });
    if (t.mast > 0) wall({ y: t.h + crown, s: 1.5 / t.w }, { y: t.h + crown + t.mast, s: 0.3 / t.w }, MAST, 0);
  }
  return { vertices: bytes.slice(0, count * VERTEX_BYTES), indices: Uint32Array.from(indices), vertexCount: count };
}

/** Four numbers a tower: its seed, its style, the width of a window, and the window column that faces the reader. */
export function towerTable(towers: readonly Tower[]): Float32Array {
  const out = new Float32Array(towers.length * 4);
  towers.forEach((t, i) => {
    const { corners, round, bay } = planOf(t);
    // The way round the plan at the point nearest to the reader, who stands at the origin.
    let best = 0;
    let near = Infinity;
    corners.forEach(([px, pz], k) => {
      const far = Math.hypot(t.x + px * Math.cos(t.turn) - pz * Math.sin(t.turn), t.z + px * Math.sin(t.turn) + pz * Math.cos(t.turn));
      if (far < near) [near, best] = [far, k];
    });
    out.set([t.seed, t.style, bay, Math.floor(round[best] / bay)], i * 4);
  });
  return out;
}

/** Height on each tower below which the sun does not reach, because another tower stands in its light. */
export function shadeLine(towers: readonly Tower[], sun: Rgb, out = new Float32Array(towers.length)): Float32Array {
  const flat = Math.hypot(sun[0], sun[2]) || 1;
  const [ux, uz, rise] = [sun[0] / flat, -sun[2] / flat, sun[1] / flat];
  if (sun[1] <= -0.02) return out.fill(4000);
  for (let i = 0; i < towers.length; i += 1) {
    const t = towers[i];
    let top = -50;
    for (let k = 0; k < towers.length; k += 1) {
      const o = towers[k];
      const dx = o.x - t.x;
      const dz = o.z - t.z;
      const along = dx * ux + dz * uz;
      if (along <= 5) continue;
      const off = Math.abs(dx * uz - dz * ux);
      const wide = (o.w + t.w * 0.4) * 0.5;
      if (off > wide) continue;
      top = Math.max(top, o.h - rise * along - (off / wide) ** 4 * 30);
    }
    out[i] = top;
  }
  return out;
}

/** Lights on masts and crowns: x, y, distance. */
export function beacons(towers: readonly Tower[]): [number, number, number][] {
  return towers.filter((t) => t.h > 230 && t.style !== 3).map((t) => [t.x, t.h + Math.min(16, 5 + t.h * 0.02) + t.mast, t.z]);
}
