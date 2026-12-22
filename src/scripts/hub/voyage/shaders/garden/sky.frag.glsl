in vec2 vUv;
out vec4 oColor;
uniform sampler2D uMoonMap;    // slope of the surface in x and y, brightness
uniform vec4 uDisc;            // middle and radius of the moon in window heights; how much a veil dims it
uniform vec3 uPhase;           // direction of the sun as the moon sees it
uniform vec4 uStarry;          // stars, Milky Way, twinkle, pixel in window heights
uniform vec4 uMeteor;          // head and tail in window heights

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

/** Stars of one size in a grid that turns with nothing: they hang still while the reader walks. */
vec3 stars(vec2 px, float cell, float share, float size, float seed) {
  vec2 g = px / cell;
  vec2 id = floor(g);
  float s = hash(id + seed);
  if (s < 1.0 - share) return vec3(0.0);
  vec2 at = vec2(hash(id + seed + 7.3), hash(id + seed + 13.1)) * 0.7 + 0.15;
  float r = length((g - id - at) * cell) / max(size, uStarry.w);
  float mag = pow((s - 1.0 + share) / share, 3.0);
  float blink = 1.0 - uStarry.z * (0.5 + 0.5 * sin(uEye.w * (0.7 + 1.9 * mag) + s * 700.0));
  float dim = min(1.0, size / uStarry.w);
  vec3 tone = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.90, 0.78), step(0.72, hash(id + seed + 3.7)));
  return tone * (0.12 + mag) * exp(-r * r * 1.6) * blink * dim * dim;
}

void main() {
  vec2 px = vec2(vUv.x * uLens.w, 1.0 - vUv.y);
  vec3 dir = normalize(vec3((px.x - uLens.y) / uLens.x, (uLens.z - px.y) / uLens.x, -1.0));
  float h = max(dir.y, 0.0);
  vec3 c = mix(uSky.rgb * vec3(1.02, 1.05, 1.24), uSky.rgb * vec3(0.24, 0.26, 0.46), pow(min(h * 2.6, 1.0), 0.65));
  c += uSky.rgb * vec3(0.46, 0.24, 0.34) * exp(-h * 9.0) + uRim.rgb * exp(-4.5 * h);

  vec2 q = (px - uDisc.xy) / uDisc.z;
  float r = length(q);
  vec2 cu = vec2(dir.x / (h + 0.16), 1.0 / (h + 0.16)) * 0.10;
  float n = texture(uNoise, cu * vec2(1.0, 2.6) + uEye.w * 0.0007).r * 0.55 + texture(uNoise, cu * vec2(2.6, 6.1) + 0.4 + uEye.w * 0.0004).r * 0.32 + texture(uNoise, cu * vec2(7.0, 15.0) + 0.1).g * 0.16;
  float cloud = smoothstep(0.47, 0.80, n) * uMoon.w;

  float clear = (1.0 - cloud) * smoothstep(1.1, 3.4, r) * smoothstep(0.0, 0.10, h) * uStarry.x;
  if (clear > 0.01) {
    vec2 band = mat2(0.80, 0.60, -0.60, 0.80) * (px - vec2(uLens.y * 0.6, 0.1));
    float way = exp(-pow((band.y + 0.10 * sin(band.x * 1.7)) / 0.17, 2.0)) * uStarry.y;
    float dust = texture(uNoise, band * vec2(0.55, 1.1) + 0.2).r;
    c += (stars(px, 0.034, 0.30 + 0.35 * way, 0.0011, 0.0) * 0.55 + stars(px, 0.013, 0.16 + 0.55 * way, 0.0007, 40.0) * 0.20 + stars(px, 0.12, 0.34, 0.0017, 90.0) * 1.25) * clear;
    c += vec3(0.013, 0.014, 0.024) * way * smoothstep(0.30, 0.72, dust) * clear;
  }
  float ray = 0.0;
  if (uMeteor.z != 0.0 || uMeteor.w != 0.0) {
    vec2 a = px - uMeteor.xy;
    vec2 b = uMeteor.zw;
    float f = clamp(dot(a, b) / dot(b, b), 0.0, 1.0);
    ray = exp(-pow(length(a - b * f) / 0.0016, 2.0)) * (1.0 - f) * (1.0 - f);
  }
  c += vec3(0.9, 0.95, 1.0) * ray * (1.0 - cloud);

  // The glow of the air round the moon, wide in thin cloud, with the faint ring that ice makes.
  float out1 = max(r - 1.0, 0.0);
  c += uMoon.rgb * (0.042 * exp(-out1 * 2.6) + 0.0075 * exp(-out1 * 0.55));
  c += uMoon.rgb * cloud * (0.040 * exp(-out1 * 0.85) + 0.0011);
  c += uMoon.rgb * vec3(1.06, 0.96, 0.84) * exp(-pow((r - 2.1) / 0.34, 2.0)) * 0.0026;

  if (r < 1.03) {
    float edge = smoothstep(1.0, 1.0 - 1.6 * uStarry.w / uDisc.z, r);
    float z = sqrt(max(1.0 - r * r, 0.0));
    vec4 m = texture(uMoonMap, q * vec2(0.5, 0.5) + 0.5);
    vec3 round = vec3(q.x, -q.y, z);
    vec3 normal = normalize(round + vec3(m.r - 0.502, m.g - 0.502, 0.0) * 2.6);
    // The rough ground of the moon is as bright near its limb as in the middle; only the last rim falls off.
    float sun = dot(normal, uPhase);
    float lit = smoothstep(-0.02, 0.16, dot(round, uPhase)) * (0.20 + 0.80 * smoothstep(-0.05, 0.55, sun));
    float tone = m.b * m.b * lit * mix(0.62, 1.0, pow(z, 0.45));
    vec3 face = vec3(1.0, 0.965, 0.90) * tone * uDisc.w + uSky.rgb * 0.55 * m.b;
    // Wisps pass in front of it.
    // The air before it shines as everywhere, so its dark side is never darker than the sky.
    vec3 disc = face * (1.0 - 0.62 * cloud) + uMoon.rgb * cloud * 0.040;
    c = mix(c, max(disc, c * 0.94) + uSky.rgb * 0.10 * m.b, edge);
  }
  oColor = vec4(c, 1.0);
}
