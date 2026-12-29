#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
#define NONE 1.
layout(location = 0) out vec4 o;

/** Plate pixel at the target's top left corner, and the target's height. */
uniform ivec2 uOrg;
uniform int uH;
uniform float uT;

float h1(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y);
}
int ix(float v) { return int(v * 255. + .5); }
float px(int i) { return float(i) / 255.; }
/** Two by two ordered pattern, -0.375 to 0.375. */
float bayer(ivec2 p) {
  int k = (p.x & 1) + 2 * (p.y & 1);
  return (k == 0 ? 0. : k == 1 ? 2. : k == 2 ? 3. : 1.) / 4. - .375;
}
/** The plate pixel being painted. */
ivec2 at() { return ivec2(int(gl_FragCoord.x), uH - 1 - int(gl_FragCoord.y)) + uOrg; }
