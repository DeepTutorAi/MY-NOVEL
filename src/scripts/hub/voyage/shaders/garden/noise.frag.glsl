#version 300 es
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 oColor;

// One tiling texture made at start: soft clouds, fine grain, pebbles, and streaks that run along v.
uint mixBits(uvec2 q) {
  q *= uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  return n ^ (n >> 15);
}
float hash(ivec2 p) { return float(mixBits(uvec2(p + 4096)) & 0xffffffu) / 16777215.0; }

float value(vec2 p, ivec2 period, int seed) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  ivec2 s = ivec2(seed, seed * 7);
  ivec2 a = i % period;
  ivec2 b = (i + 1) % period;
  return mix(mix(hash(a + s), hash(ivec2(b.x, a.y) + s), u.x), mix(hash(ivec2(a.x, b.y) + s), hash(b + s), u.x), u.y);
}

float cloud(ivec2 period, int seed, int octaves) {
  float sum = 0.0;
  float amp = 0.5;
  float all = 0.0;
  for (int o = 0; o < octaves; o++) {
    sum += amp * value(vUv * vec2(period), period, seed + o * 17);
    all += amp * amp;
    period *= 2;
    amp *= 0.55;
  }
  // Every field ends up with the same spread around one half.
  return clamp(0.5 + (sum - 0.5 * (1.0 - pow(0.55, float(octaves))) / 0.9) * 0.66 / sqrt(all) , 0.0, 1.0);
}

float pebbles(int cells) {
  vec2 p = vUv * float(cells);
  float best = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 c = ivec2(floor(p)) + ivec2(x, y);
      ivec2 w = (c + cells) % cells;
      best = min(best, distance(p, vec2(c) + vec2(hash(w + 31), hash(w + 77))));
    }
  }
  return clamp(1.0 - best * 1.2, 0.0, 1.0);
}

void main() {
  oColor = vec4(cloud(ivec2(5), 1, 5), cloud(ivec2(17), 9, 5), pebbles(30), cloud(ivec2(6, 34), 23, 4));
}
