import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boatZ, canalX, EYE_Y, eyeAt, eyeBasis, glide, liftFor, MIRROR_WIDEN, viewProjection, waterPoint, type EyeInput, type Mat4, type Vec3 } from "./camera-core";
import { LEG_M } from "./journey-core";

const input: EyeInput = { position: 1.4, lean: 0.6, drift: 0, lift: 0, open: 0, t: 3, pointer: { x: 0.3, y: -0.2 }, moonAzimuth: -0.25, bob: 1 };
const ASPECT = 16 / 9;

const project = (m: Mat4, p: Vec3) => {
  const row = (r: number) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r];
  return [row(0) / row(3), row(1) / row(3)];
};
const near = (a: number, b: number, slack = 1e-4) => assert.ok(Math.abs(a - b) < slack, `${a} is not near ${b}`);

describe("voyage camera", () => {
  it("starts at the arrival mark and only ever moves forward", () => {
    assert.ok(boatZ(0) === 0);
    assert.equal(boatZ(1), -(LEG_M + 7));
    for (let p = 0; p < 6; p += 0.01) assert.ok(boatZ(p + 0.01) < boatZ(p));
  });

  it("follows the centre of the canal with an orthonormal view", () => {
    const eye = eyeAt({ ...input, pointer: { x: 0, y: 0 }, bob: 0 });
    near(eye.at[0], canalX(eye.at[2]));
    near(eyeAt({ ...input, drift: 0.4 }).at[0] - eyeAt(input).at[0], 0.4);
    const { right, up, forward } = eyeBasis(eyeAt(input));
    const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (const [a, b] of [[right, up], [up, forward], [forward, right]] as const) near(dot(a, b), 0);
    for (const v of [right, up, forward]) near(dot(v, v), 1);
  });

  it("puts a flat reflection under the same pixel in the mirrored view, widened", () => {
    const eye = eyeAt(input);
    const [x, y] = project(viewProjection(eye, ASPECT), [2, -3, eye.at[2] - 14]);
    const [mx, my] = project(viewProjection(eye, ASPECT, true), [2, 3, eye.at[2] - 14]);
    near(mx * MIRROR_WIDEN, x);
    near(my * MIRROR_WIDEN, y);
  });

  it("finds the water under a pointer and nothing above the horizon or out of reach", () => {
    const eye = eyeAt(input);
    const hit = waterPoint(eye, ASPECT, 0.2, -0.6, 40);
    assert.ok(hit);
    const [x, y] = project(viewProjection(eye, ASPECT), [hit.x, 0, hit.z]);
    near(x, 0.2, 1e-3);
    near(y, -0.6, 1e-3);
    assert.equal(waterPoint(eye, ASPECT, 0, 0.5, 40), null);
    assert.equal(waterPoint(eye, ASPECT, 0, -0.6, 1), null);
  });

  it("lifts the head until the waterline stands where it is asked to", () => {
    for (const y of [0.45, 0.6, 0.74]) {
      const eye = eyeAt({ ...input, lift: liftFor(y), pointer: { x: 0, y: 0 }, bob: 0 });
      const [, screenY] = project(viewProjection(eye, ASPECT), [eye.at[0], EYE_Y, eye.at[2] - 1e4]);
      near((1 - screenY) / 2, y, 5e-3);
    }
  });

  it("glides to the target without overshoot, the same at 30 and 144 frames a second", () => {
    const run = (fps: number) => {
      const boat = { position: 0, velocity: 0 };
      for (let i = 0; i < fps; i += 1) {
        glide(boat, 1, 1 / fps);
        assert.ok(boat.position <= 1.0001);
      }
      return boat.position;
    };
    near(run(30), run(144), 0.01);
    const boat = { position: 0, velocity: 0 };
    for (let i = 0; i < 600; i += 1) glide(boat, 1, 1 / 60);
    near(boat.position, 1, 1e-3);
  });
});
