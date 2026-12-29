#version 300 es
// Baked once per wall: distance to the gold clouds, the stream's flow line and its bank, and the wear of the leaf.
precision highp float; uniform float uLayer; uniform vec2 uSize; out vec4 o; const float L = 5.2, HD = 2.4;
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.7)); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 11.3; a *= .5; } return s; }
void main() {
  vec2 m = gl_FragCoord.xy / uSize * vec2(L, HD); float seed = uLayer * 7.3 + 1., s = floor(uLayer / 3.), side = uLayer - s * 3., d = 1e3;
  for (int i = 0; i < 9; i++) { vec2 r = h2(vec2(seed, float(i) * 3.7)), q = h2(vec2(float(i) * 5.1, seed + 2.)); float y = .62 + (floor(float(i) / 2.) + r.x * .55) * .37, x = r.y * L, w = .25 + q.x * .95, rad = .045 + .075 * q.y; for (int j = 0; j < 2; j++) { vec2 at = j == 0 ? vec2(x, y) : vec2(x + (q.x - .5) * 1.1, y + rad * 1.55); float wj = j == 0 ? w : w * .55, rj = j == 0 ? rad : rad * .72; float c = length(vec2(max(abs(m.x - at.x) - wj, 0.), m.y - at.y)) - rj; float k = .035, h = clamp(.5 + .5 * (d - c) / k, 0., 1.); d = mix(d, c, h) - k * h * (1. - h); } }
  vec2 p = m; for (int i = 0; i < 5; i++) { vec2 r = h2(vec2(seed + 9., float(i) * 2.3)); vec2 c = vec2((float(i) + .2 + r.x * .6) * L / 5., .1 + r.y * .42), e = p - c; float a = exp(-dot(e, e) / .030) * 5.2 * (r.x > .5 ? 1. : -1.); p = c + mat2(cos(a), sin(a), -sin(a), cos(a)) * e; }
  float fl = p.y + .045 * sin(p.x * 3.1 + seed) + .03 * sin(p.x * 7.3 + seed * 2.), run = m.x + side * L; float bank = .47 + .13 * sin(run * 1.5 + s * 2.1) + .05 * sin(run * 3.7 + s * 3.57);
  o = vec4(d, fl, m.y - bank, fbm(m * vec2(2.2, 3.1) + seed));
}
