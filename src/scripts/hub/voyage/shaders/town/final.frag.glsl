#version 300 es
// Lays the planes together at the screen's own fineness, so depth moves smoothly while each pixel of the art stays whole.
precision highp float;
precision highp int;
uniform sampler2D uL0, uL1, uL2, uL3, uL4, uL5, uL6, uL7, uPal;
uniform int uLayers;
uniform vec2 uRes, uPad;
/** Screen pixels to one pixel of the art. */
uniform float uK;
uniform vec2 uOff[8];
/** Halos: centre, radius, strength; colour and plane. Specks close to the eye: the same. */
uniform vec4 uGlow[6], uGlowInk[6], uDisc[24], uDiscInk[24];
uniform int uDiscs;
/** 1 when the place stands; below that it melts in over the one before. */
uniform float uMelt;
out vec4 o;

vec2 screen() { return vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y); }
float get(sampler2D s, int i) {
  ivec2 z = textureSize(s, 0), c = ivec2(floor((screen() + uOff[i]) / uK + uPad));
  c = clamp(c, ivec2(0), z - 1);
  return texelFetch(s, ivec2(c.x, z.y - 1 - c.y), 0).r;
}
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
float bayer4(ivec2 p) {
  int x = p.x & 3, y = p.y & 3, v = 0;
  for (int k = 1; k >= 0; k--) {
    int a = (x >> k) & 1, b = (y >> k) & 1;
    v += (b * 2 ^ a * 3) << (2 * (1 - k));
  }
  return (float(v) + .5) / 16.;
}

void main() {
  vec2 g = floor(screen() / uK);
  if (uMelt < 1.) {
    // snow settling: from the top, in soft drifts with a checkered edge
    float place = .55 * vn(g / 34. + 3.) + .25 * vn(g / 11.) + .2 * g.y * uK / uRes.y;
    if (place * .8 + bayer4(ivec2(g)) * .2 > uMelt * 1.02) discard;
  }
  int at = 0;
  float v = 1.;
  if (uLayers > 7 && v == 1.) { v = get(uL7, 7); at = 7; }
  if (uLayers > 6 && v == 1.) { v = get(uL6, 6); at = 6; }
  if (uLayers > 5 && v == 1.) { v = get(uL5, 5); at = 5; }
  if (uLayers > 4 && v == 1.) { v = get(uL4, 4); at = 4; }
  if (uLayers > 3 && v == 1.) { v = get(uL3, 3); at = 3; }
  if (uLayers > 2 && v == 1.) { v = get(uL2, 2); at = 2; }
  if (uLayers > 1 && v == 1.) { v = get(uL1, 1); at = 1; }
  if (v == 1.) { v = get(uL0, 0); at = 0; }
  vec3 col = texelFetch(uPal, ivec2(v < 1. ? int(v * 255. + .5) : 1, 0), 0).rgb;
  for (int i = 0; i < uDiscs; i++) {
    vec4 q = uDisc[i];
    int plane = int(uDiscInk[i].w + .5);
    if (at > plane) continue;
    vec2 d = floor((screen() + uOff[plane]) / uK + uPad) + .5 - q.xy;
    if (dot(d, d) < q.z * q.z) col = mix(col, uDiscInk[i].rgb, q.w);
  }
  for (int i = 0; i < 6; i++) {
    vec4 q = uGlow[i];
    int plane = int(uGlowInk[i].w + .5);
    if (q.w <= 0. || at > plane) continue;
    float r = length((floor((screen() + uOff[plane]) / uK + uPad) + .5 - q.xy) / q.z);
    float s = q.z > 40. ? exp(-r * r * 3.2) : r < .4 ? 1. : r < .7 ? .55 : r < 1. ? .25 : 0.;
    col = 1. - (1. - col) * (1. - uGlowInk[i].rgb * q.w * s);
  }
  o = vec4(col, 1);
}
