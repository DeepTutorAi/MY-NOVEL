#version 300 es
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 oColor;

// One tiling texture made at start: two cloud fields and the slopes of a water surface.
uint mixBits(uvec2 q) {
  q *= uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  return n ^ (n >> 15);
}
float hash(ivec2 p) { return float(mixBits(uvec2(p + 4096)) & 0xffffffu) / 16777215.0; }

float valueNoise(vec2 p, int period, int seed) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  ivec2 s = ivec2(seed, seed * 7);
  ivec2 a = i % period;
  ivec2 b = (i + 1) % period;
  return mix(mix(hash(a + s), hash(ivec2(b.x, a.y) + s), u.x), mix(hash(ivec2(a.x, b.y) + s), hash(b + s), u.x), u.y);
}

float cloud(vec2 uv, int period, int seed) {
  float sum = 0.0;
  float amp = 0.5;
  for (int o = 0; o < 6; o++) {
    sum += amp * valueNoise(uv * float(period), period, seed + o * 17);
    period *= 2;
    amp *= 0.5;
  }
  return sum;
}

void main() {
  vec2 slope = vec2(0.0);
  for (int i = 0; i < 40; i++) {
    float r = hash(ivec2(i, 3));
    float turn = (hash(ivec2(i, 5)) - 0.5) * 3.4;
    float size = 2.0 + 26.0 * r * r;
    vec2 k = round(vec2(sin(turn), cos(turn)) * size);
    float n = max(length(k), 1.0);
    slope += k / n * cos(6.2831853 * (dot(k, vUv) + hash(ivec2(i, 9)))) / pow(n, 0.35);
  }
  float a = cloud(vUv, 4, 1);
  float b = cloud(vUv + 0.07 * a, 6, 91);
  oColor = vec4(a, b, 0.5 + 0.11 * slope);
}
