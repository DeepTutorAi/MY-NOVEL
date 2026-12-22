// The great armillary's rings as geometry (pure). The unit is its radius; x right, y up, z towards the
// reader. Part 0 is the standing frame, part 1 the sphere that turns inside it, part 2 the small sun.

type Vec3 = readonly [number, number, number];

/** x y z part (its fraction, doubled, is the place across the band), normal x y z, distance along the ring. */
export const BALL_STRIDE = 8;

export interface BallGeometry {
  vertices: Float32Array;
  indices: Uint16Array;
}

const TAU = Math.PI * 2;
/** Tilt of the ecliptic, the band the sun walks. */
const TILT = 0.409;

/** Rows of a rotation about x, then y. */
export function turnOf(aboutX: number, aboutY: number, aboutZ = 0): number[] {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(aboutX), Math.sin(aboutX), Math.cos(aboutY), Math.sin(aboutY), Math.cos(aboutZ), Math.sin(aboutZ)];
  // Column-major Rz * Rx * Ry.
  return [
    cz * cy - sz * sx * sy, sz * cy + cz * sx * sy, -cx * sy,
    -sz * cx, cz * cx, sx,
    cz * sy + sz * sx * cy, sz * sy - cz * sx * cy, cx * cy,
  ];
}

export function buildBall(): BallGeometry {
  const vertices: number[] = [];
  const indices: number[] = [];

  /** A flat band round the y axis at height `y`, carried by a rotation. */
  const band = (part: number, radius: number, wide: number, thick: number, y = 0, tiltX = 0, tiltZ = 0, segments = 132) => {
    const turn = turnOf(tiltX, 0, tiltZ);
    const apply = ([a, b, c]: Vec3): Vec3 => [
      turn[0] * a + turn[3] * b + turn[6] * c,
      turn[1] * a + turn[4] * b + turn[7] * c,
      turn[2] * a + turn[5] * b + turn[8] * c,
    ];
    const [t, w] = [thick / 2, wide / 2];
    // Four faces with their own normals, so the edges stay crisp.
    const faces: { a: [number, number]; b: [number, number]; n: [number, number] }[] = [
      { a: [t, -w], b: [t, w], n: [1, 0] },
      { a: [t, w], b: [-t, w], n: [0, 1] },
      { a: [-t, w], b: [-t, -w], n: [-1, 0] },
      { a: [-t, -w], b: [t, -w], n: [0, -1] },
    ];
    for (const { a, b, n } of faces) {
      const first = vertices.length / BALL_STRIDE;
      for (let i = 0; i <= segments; i += 1) {
        const angle = (i / segments) * TAU;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const normal = apply([n[0] * c, n[1], n[0] * s]);
        // The narrow faces have no width worth drawing on: they count as edge.
        const across = n[0] === 0 ? [0, 0] : [0.02, 0.48];
        [a, b].forEach(([dr, dy], k) => vertices.push(...apply([(radius + dr) * c, y + dy, (radius + dr) * s]), part + across[k], ...normal, angle * radius));
        if (i === 0) continue;
        const at = first + i * 2;
        indices.push(at - 2, at - 1, at, at - 1, at + 1, at);
      }
    }
  };

  const ball = (part: number, radius: number, rows = 14, columns = 28) => {
    const first = vertices.length / BALL_STRIDE;
    for (let j = 0; j <= rows; j += 1) {
      const v = (j / rows) * Math.PI;
      for (let i = 0; i <= columns; i += 1) {
        const u = (i / columns) * TAU;
        const n: Vec3 = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)];
        vertices.push(n[0] * radius, n[1] * radius, n[2] * radius, part + 0.25, ...n, u * radius);
        if (i === 0 || j === 0) continue;
        const at = first + j * (columns + 1) + i;
        indices.push(at, at - 1, at - columns - 1, at - 1, at - columns - 2, at - columns - 1);
      }
    }
  };

  const wide = 0.045;
  const thick = 0.018;
  const quarter = Math.PI / 2;
  // The frame: the meridian that holds the poles and one across it.
  band(0, 1, wide, thick, 0, quarter);
  band(0, 0.975, wide, thick, 0, 0, quarter);
  // The sphere: equator, tropics, polar circles, two hour circles and the broad band of the ecliptic.
  band(1, 0.93, wide * 1.5, thick);
  band(1, 0.9, wide * 2.3, thick * 0.7, 0, TILT);
  for (const y of [0.4, -0.4]) band(1, 0.93 * Math.sqrt(1 - y * y), wide * 0.7, thick, 0.93 * y);
  for (const y of [0.88, -0.88]) band(1, 0.93 * Math.sqrt(1 - y * y), wide * 0.6, thick, 0.93 * y, 0, 0, 56);
  band(1, 0.86, wide * 0.7, thick * 0.8, 0, quarter);
  band(1, 0.86, wide * 0.7, thick * 0.8, 0, 0, quarter);
  // The axis is a very narrow, very tall band.
  band(1, 0.004, 2.1, 0.016, 0, 0, 0, 10);
  ball(2, 0.16);

  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}
