#version 300 es
// Worked out once for each wall: distance to the edge of the gold clouds, the line of the stream's flow, height over
// its bank, and wear of the leaf.
precision highp float;
uniform float uLayer;
uniform vec2 uSize;
out vec4 oGround;

float h1(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.7)); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * vn(p);
    p = p * 2.03 + 11.3;
    a *= 0.5;
  }
  return s;
}

void main() {
  vec2 m = gl_FragCoord.xy / uSize * vec2(5.2, 2.4);
  float seed = uLayer * 7.3 + 1.0, season = floor(uLayer / 3.0), side = uLayer - season * 3.0;
  // Clouds of gold: flat bars with round ends, two to a cloud, grown together.
  float d = 1e3;
  for (int i = 0; i < 9; i++) {
    vec2 r = h2(vec2(seed, float(i) * 3.7)), q = h2(vec2(float(i) * 5.1, seed + 2.0));
    float y = 0.62 + (floor(float(i) / 2.0) + r.x * 0.55) * 0.37, x = r.y * 5.2, w = 0.25 + q.x * 0.95, high = 0.045 + 0.075 * q.y;
    for (int j = 0; j < 2; j++) {
      vec2 at = j == 0 ? vec2(x, y) : vec2(x + (q.x - 0.5) * 1.1, y + high * 1.55);
      float wide = j == 0 ? w : w * 0.55, round = j == 0 ? high : high * 0.72;
      float c = length(vec2(max(abs(m.x - at.x) - wide, 0.0), m.y - at.y)) - round;
      float h = clamp(0.5 + 0.5 * (d - c) / 0.035, 0.0, 1.0);
      d = mix(d, c, h) - 0.035 * h * (1.0 - h);
    }
  }
  // The stream: level lines wound up by five eddies.
  vec2 p = m;
  for (int i = 0; i < 5; i++) {
    vec2 r = h2(vec2(seed + 9.0, float(i) * 2.3));
    vec2 c = vec2((float(i) + 0.2 + r.x * 0.6) * 1.04, 0.1 + r.y * 0.42), e = p - c;
    float a = exp(-dot(e, e) / 0.030) * 5.2 * (r.x > 0.5 ? 1.0 : -1.0);
    p = c + mat2(cos(a), sin(a), -sin(a), cos(a)) * e;
  }
  float flow = p.y + 0.045 * sin(p.x * 3.1 + seed) + 0.03 * sin(p.x * 7.3 + seed * 2.0), run = m.x + side * 5.2;
  float bank = 0.47 + 0.13 * sin(run * 1.5 + season * 2.1) + 0.05 * sin(run * 3.7 + season * 3.57);
  oGround = vec4(d, flow, m.y - bank, fbm(m * vec2(2.2, 3.1) + seed));
}
