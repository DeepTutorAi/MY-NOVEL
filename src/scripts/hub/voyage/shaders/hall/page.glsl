#version 300 es
precision highp float;
precision highp sampler2DArray;
// The page as every program of the library sees it. x runs from the middle of the column, y from the top of the page.
uniform vec4 uView;    // width and height of the canvas in page px, page y of its top, how far the page has scrolled
uniform float uTime;

/** A layer that scrolls at `rate` of the page's speed stands lower on the page the further the page has scrolled. */
float pageY(float y, float rate) { return y + (1.0 - rate) * uView.w; }
vec4 toScreen(vec2 page) { return vec4(page.x / uView.x * 2.0, 1.0 - (page.y - uView.z) / uView.y * 2.0, 0.0, 1.0); }

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** Candles never burn quite still: within a tenth, slow enough not to flash. */
float flicker(float seed) {
  float t = uTime + seed * 13.0;
  return 1.0 + 0.045 * sin(t * 7.1) * sin(t * 2.3 + seed) + 0.035 * sin(t * 3.7 + seed * 5.0) + 0.02 * sin(t * 1.3);
}
