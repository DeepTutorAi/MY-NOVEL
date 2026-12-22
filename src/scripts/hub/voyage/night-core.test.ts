import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nightAt } from "../world/world-core";
import { FOV_Y } from "./camera-core";
import { CANAL_WEATHER, linearOf, mixRgb, nightLight, type CanalWeather } from "./night-core";

describe("voyage night", () => {
  it("keeps the moon inside the frame and left of the centre at every hour", () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      const light = nightLight(nightAt(hour), "clear", 0);
      assert.ok(light.moonHeight > 0.12 && light.moonHeight < FOV_Y / 2 + 0.03, `height ${light.moonHeight} at ${hour}`);
      assert.ok(light.moonAzimuth < -0.12 && light.moonAzimuth > -0.4, `azimuth ${light.moonAzimuth} at ${hour}`);
    }
  });

  it("gives finite, positive light in every weather, from arrival to landing", () => {
    for (const weather of Object.keys(CANAL_WEATHER) as CanalWeather[]) {
      for (const open of [0, 0.5, 1]) {
        for (const hour of [18, 21, 3, 5.9, 12]) {
          const { moonAzimuth, moonHeight, ...light } = nightLight(nightAt(hour), weather, open);
          assert.ok(Number.isFinite(moonAzimuth + moonHeight));
          for (const value of Object.values(light).flat()) assert.ok(Number.isFinite(value) && value >= 0);
        }
      }
    }
  });

  it("lets mist hide the stars and rain cover the moon", () => {
    const clock = nightAt(22);
    const clear = nightLight(clock, "clear", 0);
    assert.ok(nightLight(clock, "mist", 0).stars < clear.stars);
    assert.ok(nightLight(clock, "mist", 0).mist[0] > clear.mist[0]);
    assert.ok(nightLight(clock, "shower", 0).moon[2] < clear.moon[2]);
    assert.equal(clear.rain, 0);
  });

  it("reads story colours as linear light and refuses anything else", () => {
    assert.deepEqual(linearOf("#ffffff"), [1, 1, 1]);
    assert.deepEqual(linearOf(" #000000 "), [0, 0, 0]);
    assert.equal(linearOf("red"), null);
    assert.equal(linearOf("#fff"), null);
    assert.deepEqual(mixRgb([0, 0, 0], [1, 2, 4], 0.5), [0.5, 1, 2]);
  });
});
