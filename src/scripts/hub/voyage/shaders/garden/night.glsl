#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;

// What every surface of the garden shares: the eye, the moon ahead, the lanterns, the air. garden-renderer.ts fills it.
layout(std140) uniform Night {
  vec4 uEye;      // place; time
  vec4 uLens;     // focal length, middle, horizon from the top, all in window heights; aspect
  vec4 uMoonD;    // direction to the moon; wind
  vec4 uMoon;     // its light; clouds
  vec4 uSky;      // light of the sky; wetness
  vec4 uAir;      // even haze, mist, height of the mist in m, haze that grows with distance
  vec4 uAccent;   // colour of the attended story; amount
  vec4 uCount;    // lanterns, lanterns worked out per pixel, rain, how dark wings before a flame make the garden
  vec4 uLamp[8];  // place; size
  vec4 uGlow[8];  // light; turn of its cage, below -9 for none
  vec4 uCast;     // wings close to a lantern: place; lantern, below 0 for none
  vec4 uCastTo;   // from metres to the wings' picture
  vec4 uRim;      // light of the last hour of dusk or the first of dawn, low over the horizon
};
uniform sampler2D uNoise;

const float PI = 3.14159265;
const float BROOK_Z = -22.0;

float path(float z) { return 1.1 * sin(-z * 0.11) - 0.25 * sin(-z * 0.26); }

/** 1 on the bridge, 0 beside it. */
float deck(vec2 p) { return smoothstep(1.34, 1.14, abs(p.x - path(p.y))); }

/** Height of the ground: even on the path, rising beside it, cut by the brook, a shallow bowl in the meadow. */
float ground(vec2 p) {
  float u = abs(p.x - path(p.y));
  float side = smoothstep(0.85, 3.6, u) * (1.0 - 0.75 * smoothstep(-52.0, -62.0, p.y));
  float cut = (p.y - BROOK_Z) / 1.15;
  float arch = (p.y - BROOK_Z) / 1.9;
  float on = deck(p);
  return side * (0.30 + 0.05 * sin(p.x * 1.3 + p.y * 0.7)) + smoothstep(4.0, 12.0, u) * 0.35 * (1.0 - smoothstep(-50.0, -62.0, p.y)) - 0.62 * exp(-cut * cut * cut * cut) * (1.0 - on) + on * max(0.42 * exp(-arch * arch) - 0.05, 0.0);
}

vec4 project(vec3 p) {
  float d = uEye.z - p.z;
  float x = uLens.y * d + uLens.x * (p.x - uEye.x);
  float y = uLens.z * d - uLens.x * (p.y - uEye.y);
  return vec4(2.0 * x / uLens.w - d, d - 2.0 * y, (d * 170.25 - 85.0) / 169.75, d);
}

/** Share of the light that gets lost between a place and the eye. */
float veil(vec3 p) {
  vec3 v = p - uEye.xyz;
  float len = length(v);
  float a = max(uEye.y, 0.0);
  float b = max(p.y, 0.0);
  float rise = abs(b - a);
  float low = rise < 0.02 ? exp(-a / uAir.z) : uAir.z * (exp(-min(a, b) / uAir.z) - exp(-max(a, b) / uAir.z)) / rise;
  vec2 q = p.xz * 0.045 + vec2(uEye.w * 0.004, 0.0);
  float patches = textureLod(uNoise, q, 2.0).r * 0.7 + textureLod(uNoise, q * 2.7 + 0.3, 2.0).r * 0.5;
  float depth = uAir.x * max(len - 1.5, 0.0) + uAir.w * len * len + uAir.y * max(len - 1.0, 0.0) * low * (0.25 + 1.5 * smoothstep(0.35, 0.85, patches));
  return 1.0 - exp(-depth);
}

vec3 airColour(vec3 dir) {
  float m = max(dot(dir, uMoonD.xyz), 0.0);
  float m2 = m * m;
  float m8 = m2 * m2 * m2 * m2;
  float m44 = m8 * m8 * m8 * m8 * m8 * m2 * m2;
  return uSky.rgb * (0.5 + 0.5 * max(dir.y, 0.0)) + uMoon.rgb * (0.0032 + 0.010 * m8 + 0.055 * m44) + uAccent.rgb * uAccent.w * 0.012 + uRim.rgb * exp(-4.5 * max(dir.y, 0.0));
}

/** Moonlight comes through a crown far ahead: long soft bars that run towards the reader. */
float bars(vec3 p) {
  vec2 m = normalize(uMoonD.xz);
  vec2 q = p.xz - uMoonD.xz / max(uMoonD.y, 0.12) * p.y;
  float a = dot(q, vec2(-m.y, m.x));
  float b = dot(q, m);
  float n = textureLod(uNoise, vec2(a * 0.085, b * 0.011 + 0.2), 1.0).r * 0.65 + textureLod(uNoise, vec2(a * 0.27 + 0.4, b * 0.030), 1.0).r * 0.45;
  return mix(0.07, 1.0, smoothstep(0.41, 0.62, n));
}

/** The path is the clearing: its edges lie in the shadow of the trees. The meadow lies open. */
float open(vec3 p) {
  float u = (p.x - path(p.z)) / 3.4;
  float wide = smoothstep(-50.0, -60.0, p.z);
  return mix(0.30, 1.0, max(mix(exp(-u * u), 1.0, smoothstep(1.2, 4.2, p.y)), wide));
}
