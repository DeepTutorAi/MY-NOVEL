// The hour, shared by everything that is lit or mirrors the sky; explained where it is filled (fillAir in tower-renderer.ts).
layout(std140) uniform Air {
  vec4 uSun, uSunCol, uZenith, uMiddle, uHorizon, uLow, uHigh, uGlow, uHaze, uHazeSun, uDome, uFog, uNight, uPlay, uProj, uView, uFrame;
};

float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }

// Clear air without disc, stars or clouds.
vec3 skyBase(vec3 d) {
  float h = max(d.y, 0.), mu = clamp(dot(d, uSun.xyz), 0., 1.);
  float az = clamp(dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5, 0., 1.);
  vec3 c = mix(uZenith.rgb, uMiddle.rgb, exp(-h * 3.2));
  c = mix(c, uHorizon.rgb, exp(-h * 9.));
  float under = .10 + .22 * pow(az, 7.) + .68 * pow(az, 34.);
  c *= 1. - .86 * (1. - uGlow.w) * max(under * exp(-h * 11.), pow(mu, 70.)); // the clear dawn's band stands in the blue, it is not mixed with it
  // At dawn the side away from the sun still belongs to the night.
  vec2 f = normalize(d.xz + 1e-5), u = normalize(uSun.xz); under *= 1. - (1. - uGlow.w) * .8 * smoothstep(.02, .46, f.y * u.x - f.x * u.y);
  c += uLow.rgb * (.75 * exp(-h * mix(62., 46., uGlow.w)) + mix(.09, .25, uGlow.w) * exp(-h * 18.)) * under + uHigh.rgb * (mix(.95, .7, uGlow.w) * exp(-h * 20.) + mix(.03, .3, uGlow.w) * exp(-h * 9.)) * (.12 + .88 * pow(az, 14.)) * mix(1. - .8 * smoothstep(.02, .46, f.y * u.x - f.x * u.y), 1., uGlow.w);
  c += uHigh.rgb * vec3(.8, .62, 1.05) * .20 * exp(-pow((h - .14) / .08, 2.)) * pow(1. - az, 2.); // the pink belt opposite the sun
  c += uGlow.rgb * (mix(.004, .03, uGlow.w) * pow(mu, 6.) + .30 * pow(mu, mix(230., 60., uGlow.w)) + .9 * pow(mu, 460.));
  c += vec3(.62, .60, .70) * uNight.w * exp(-h * 12.) + vec3(.55, .62, .95) * uDome.w * exp(-h * 5.);
  return c;
}
