#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision mediump sampler2DArray;

// What every surface shares in one frame; filled once per frame by canal-renderer.ts.
layout(std140) uniform Air {
  vec4 aEye;        // xyz, scene time
  vec4 aMist;       // density at the water, fall-off with height, even density, strength of the sheets
  vec4 aMoonDir;    // xyz, mean light of the trees now (0..1)
  vec4 aMoon;       // rgb, chop of the water
  vec4 aAirLow;     // rgb, wind
  vec4 aAirHigh;    // rgb, flash clock
  vec4 aAccent;     // the attended story's colour, scaled by how much of it is in the air; w is that share
  vec4 aLanternAt;  // xyz, flicker
  vec4 aLantern;
  vec4 aWindow;     // colour of lamplight behind glass
  vec4 aCore;       // direction of the far end of the canal, strength of the light in it
  vec4 uHouses[8];  // houses, then coming boats: x, z, light, how far it takes the attended story's colour
};
#define uEye aEye.xyz
#define uTime aEye.w
#define uMist aMist
#define uMoonDir aMoonDir.xyz
#define uSwarm aMoonDir.w
#define uMoon aMoon.rgb
#define uChop aMoon.w
#define uAirLow aAirLow.rgb
#define uWind aAirLow.w
#define uAirHigh aAirHigh.rgb
#define uClock aAirHigh.w
#define uAccent aAccent.rgb
#define uLanternAt aLanternAt.xyz
#define uFlicker aLanternAt.w
#define uLantern aLantern.rgb
#define uWindow aWindow.rgb

// Lamplight of a house or a boat.
vec3 lamplight(int slot) {
  float own = 0.55 * uHouses[slot].w;
  return (uWindow * (1.0 - own * aAccent.w) + uAccent * 0.62 * own) * uHouses[slot].z;
}

// The colour of deep mist in a direction. Sky, far trees and water all end in it, so they meet
// without a seam. It is bright only low over the water: above the mist the night is ink.
vec3 air(vec3 dir) {
  float up = max(dir.y, 0.0);
  float toMoon = max(dot(dir, uMoonDir), 0.0);
  vec3 c = mix(uAirLow, uAirHigh, 1.0 - exp(-up * 12.0));
  c += uAirLow * exp(-up * 27.0) * (0.45 + 1.3 * pow(toMoon, 5.0));
  c += uMoon * (0.005 * pow(toMoon, 9.0) + 0.020 * pow(toMoon, 90.0));
  // Where the canal turns, the mist holds a little light of its own.
  float core = max(dot(dir, aCore.xyz), 0.0);
  c += vec3(0.060, 0.058, 0.047) * aCore.w * (pow(core, 1500.0) + 0.42 * pow(core, 210.0)) * exp(-up * 9.0);
  c += uAccent * 0.045 * exp(-up * 11.0);
  return c * exp(min(dir.y, 0.0) * 4.5);
}

// Light left after the way from the eye to p, through mist that lies on the water. The first
// metres are free of it, so what is close stays deep.
float clearness(vec3 p) {
  vec3 d = p - uEye;
  float rise = uMist.y * d.y;
  float mean = abs(rise) > 1e-3 ? (1.0 - exp(-rise)) / rise : 1.0;
  float way = max(length(d) - 5.0, 0.0);
  return exp(-way * (uMist.z + uMist.x * exp(-uMist.y * uEye.y) * mean));
}
