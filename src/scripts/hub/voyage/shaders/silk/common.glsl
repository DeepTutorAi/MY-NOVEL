#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec4 uView;    // window size in css px, device px per css px, seconds
uniform vec4 uPage;    // scroll, longest scroll, window y of the pool's middle and of the shore
uniform vec4 uAisle;   // left and right edge of the cards' column, width of the free strip beside it, spare
uniform vec4 uForm;    // the two forms the silk is between, how far, spare
uniform vec2 uSheet;   // window y of the canvas's top edge, its height: it lies on the page and reaches past the window
const float POINTS = 128.0;
const float STRANDS = 4096.0;
const float LOCK = 64.0;

/** For whole numbers, negative ones too: a negative float has no defined value as uint, an int has. */
float h1(float n) {
  uint x = uint(int(n) + 71) * 374761393u;
  x = (x ^ (x >> 13u)) * 1274126177u;
  return float((x ^ (x >> 16u)) & 0xffffffu) / 16777216.0;
}
/** Of any number; pow(x, 2.0) is not defined below zero. */
float sq(float x) { return x * x; }
float h2(float n, float k) { return h1(n * 7.0 + k * 131071.0); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = i.x + i.y * 157.0;
  return mix(mix(h1(a), h1(a + 1.0), f.x), mix(h1(a + 157.0), h1(a + 158.0), f.x), f.y);
}
/** Light and tone travel in one number, see packLight in silk-shape.ts. */
float lightOf(float w) { return mod(w, 8.0); }
float toneOf(float w) { return (floor(w / 8.0) - 8.0) / 7.0; }
float packed(float light, float tone) { return floor(8.5 + 7.0 * clamp(tone, -1.0, 1.0)) * 8.0 + clamp(light, 0.0, 7.9); }
vec4 onScreen(vec2 p) { return vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - (p.y - uSheet.x) / uSheet.y * 2.0, 0.0, 1.0); }
/** Window px of a place on the canvas, 0..1 from its bottom left corner. */
vec2 inWindow(vec2 uv) { return vec2(uv.x * uView.x, uSheet.x + (1.0 - uv.y) * uSheet.y); }
