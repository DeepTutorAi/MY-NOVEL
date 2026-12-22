in vec2 vUv;
out vec4 oColor;
uniform sampler2D uNoise;
uniform mat3 uBasis;      // right, up, forward of the eye
uniform vec2 uSpread;     // half extent of the view at distance 1
uniform float uFlip;      // -1 in the mirrored pass
uniform float uPixel;     // radians per pixel
uniform float uStars;
uniform float uCloud;
uniform vec4 uMeteor;     // head azimuth and height, progress, length
uniform float uDisc;      // 0 leaves the moon's disc out: the water draws its own path

float hash1(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 stars(vec2 at, float grid, float rarity) {
  vec2 cell = floor(at * grid);
  float h = hash1(cell);
  if (h > rarity) return vec3(0.0);
  vec2 spot = vec2(hash1(cell + 7.1), hash1(cell + 3.7)) * 0.7 + 0.15;
  float d = length((at * grid - cell - spot) / grid);
  float power = pow(hash1(cell + 11.3), 5.0);
  float size = uPixel * (0.62 + 0.5 * power);
  float twinkle = 0.78 + 0.22 * sin(uTime * (1.1 + 2.3 * h / rarity) + h * 900.0);
  vec3 tint = mix(vec3(1.0, 0.86, 0.72), vec3(0.74, 0.86, 1.0), hash1(cell + 5.9));
  return tint * (0.05 + 0.95 * power) * twinkle * exp(-d * d / (size * size));
}

// The face of the moon: a few wide dark plains with ragged shores on a faintly mottled ground.
float plains(vec2 p) {
  float d = exp(-dot(p - vec2(-0.34, 0.42), p - vec2(-0.34, 0.42)) * 9.0);
  d += 0.85 * exp(-dot(p - vec2(-0.60, 0.04), p - vec2(-0.60, 0.04)) * 8.0);
  d += 0.90 * exp(-dot(p - vec2(0.24, 0.40), p - vec2(0.24, 0.40)) * 22.0);
  d += 0.95 * exp(-dot(p - vec2(0.42, 0.10), p - vec2(0.42, 0.10)) * 15.0);
  d += 0.70 * exp(-dot(p - vec2(-0.22, -0.40), p - vec2(-0.22, -0.40)) * 13.0);
  d += 0.75 * exp(-dot(p - vec2(0.72, 0.30), p - vec2(0.72, 0.30)) * 70.0);
  return min(d, 1.0);
}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 dir = normalize(uBasis * vec3(ndc * uSpread, 1.0));
  dir.y *= uFlip;
  vec3 c = air(dir);
  if (dir.y > 0.0) {
    vec2 at = vec2(atan(dir.x, -dir.z), asin(dir.y));
    float high = smoothstep(0.05, 0.42, dir.y);
    float off = length(dir - uMoonDir);

    // The river of stars rises where the canal ends and leans over the right bank.
    float across = dot(dir, vec3(0.834, -0.551, 0.010));
    float dust = smoothstep(0.26, 0.74, texture(uNoise, at * vec2(0.9, 1.5) + 0.2).r);
    float grain = smoothstep(0.28, 0.72, texture(uNoise, at * 2.3).g);
    float band = exp(-across * across * 46.0) * (0.22 + 0.95 * dust) * (0.50 + 0.80 * grain);
    band *= 1.0 - 0.6 * exp(-pow(across - 0.05 + 0.24 * (dust - 0.5), 2.0) * 300.0);
    float veil = smoothstep(0.10, 0.75, off);
    c += vec3(0.0400, 0.0560, 0.1080) * band * high * veil * uStars;

    // Thin cloud, silvered where it crosses the moon.
    vec2 plane = dir.xz / (dir.y + 0.16);
    float sheet = texture(uNoise, plane * vec2(0.10, 0.17) + vec2(uTime * 0.0011, 0.0)).r;
    sheet += 0.5 * (texture(uNoise, plane * vec2(0.31, 0.52) - vec2(uTime * 0.0017, 0.0)).g - 0.5);
    float cover = smoothstep(0.44, 0.72, sheet) * uCloud * smoothstep(0.0, 0.16, dir.y);

    vec3 far = (stars(at, 150.0, 0.14 + 0.8 * band) * 0.8 + stars(at, 62.0, 0.24) + stars(at + 3.1, 27.0, 0.2) * 2.2) * uStars;
    c += far * smoothstep(0.03, 0.26, dir.y) * mix(0.12, 1.0, veil) * (1.0 - 0.85 * cover) * 0.7;

    // The moon: its disc, a tight bright ring of air, and a wide faint one.
    float radius = 0.0262;
    float disc = 1.0 - smoothstep(radius - uPixel * 1.2, radius + uPixel * 0.8, off);
    vec2 face = vec2(dot(dir, normalize(vec3(-uMoonDir.z, 0.0, uMoonDir.x))), dir.y - uMoonDir.y) / radius;
    vec3 body = vec3(0.0);
    if (disc > 0.0) {
      vec2 shore = texture(uNoise, face * 0.23 + 0.17).rg - 0.5 + 0.6 * (texture(uNoise, face * 0.71 + 0.6).ba - 0.5);
      float ground = 1.0 + 0.20 * (texture(uNoise, face * 0.62 + 0.4).g - 0.5);
      body = vec3(1.0, 0.962, 0.885) * ground * (1.0 - 0.36 * plains(face + shore * 0.34)) * (0.84 + 0.16 * sqrt(max(0.0, 1.0 - dot(face, face))));
    }
    c += cover * uMoon * (0.0035 + 0.070 * exp(-off * 7.0));
    c = mix(c, body * 1.08 * dot(uMoon, vec3(0.40)) + c * 0.2, disc * uDisc * (1.0 - 0.18 * cover));
    c += uMoon * (0.13 * exp(-max(off - radius, 0.0) * 74.0) + 0.040 * exp(-off * 13.0)) * mix(vec3(1.0), vec3(1.10, 1.0, 0.86), exp(-pow((off - 0.085) * 34.0, 2.0))) * (1.0 - disc * 0.8);

    if (uMeteor.w > 0.0) {
      vec2 run = normalize(vec2(-0.86, -0.5));
      vec2 rel = at - uMeteor.xy;
      float along = dot(rel, -run);
      float side = abs(dot(rel, vec2(-run.y, run.x)));
      float tail = step(0.0, along) * exp(-along / uMeteor.w * 3.2) * (1.0 - smoothstep(0.0, uMeteor.w, along));
      c += vec3(0.85, 0.95, 1.0) * tail * exp(-side * side / (uPixel * uPixel * 1.1)) * sin(3.14159 * uMeteor.z) * 1.5;
    }
  }
  oColor = vec4(c, 1.0);
}
