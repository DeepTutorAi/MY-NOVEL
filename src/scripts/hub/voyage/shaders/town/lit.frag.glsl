// Parts whose light moves. A pixel knows its part and how strongly each lamp falls on it; the lamps of this moment choose
// the step on the part's ramp of paints. Slices: [part, nudge, glow paint, cover] [fire 1-3, moon] [sky, lamp, circuit, paint when dark].
uniform sampler2DArray uParts;
uniform sampler2D uRamp, uCircuits;
/** Three fires and the street lamp; moon or sun, the open sky, and how much of those two the things get beside the walls. */
uniform vec4 uFire;
uniform vec3 uCold;
/** Where the steps begin (as logarithms), for walls and for things: warm and cold. */
uniform vec4 uWarmCut[2], uColdCut[2];
in vec2 vAt;
flat in vec4 vInk;
flat in vec2 vSpan;

int rung(float light, vec4 cut, float wob) {
  float l = log(max(light, 1e-6)) + wob;
  return int(l > cut.x) + int(l > cut.y) + int(l > cut.z) + int(l > cut.w);
}

float paint(ivec2 q) {
  if (q.x < 0 || q.y < 0 || q.x >= int(vSpan.x) || q.y >= int(vSpan.y)) return NONE;
  ivec2 s = q + ivec2(vInk.xy + .5);
  vec4 a = texelFetch(uParts, ivec3(s, 0), 0);
  if (a.a < .5) return NONE;
  vec4 c = texelFetch(uParts, ivec3(s, 2), 0);
  if (a.b < NONE) {
    if (texelFetch(uCircuits, ivec2(ix(c.b), 0), 0).r > .5) return a.b;
    if (c.a < NONE) return c.a;
  }
  vec4 b = texelFetch(uParts, ivec3(s, 1), 0);
  b *= b * .7;
  c *= c * .7;
  int n = ix(a.g), wall = n >= 8 ? 1 : 0;
  n -= 8 * wall + 2;
  float wob = wall == 1 ? bayer(s) * .3 : 0.;
  int w = rung(dot(b.rgb, uFire.rgb) + c.g * uFire.w, uWarmCut[wall], wob);
  int k = rung((b.a * uCold.x + c.r * uCold.y) * (wall == 1 ? 1. : uCold.z), uColdCut[wall], wob);
  return texelFetch(uRamp, ivec2(ix(a.r), w >= k ? clamp(w + n, 0, 4) : 5 + clamp(k + n, 0, 4)), 0).r;
}

void main() {
  ivec2 q = ivec2(vAt);
  float c = paint(q);
  if (c >= NONE) discard;
  // no pixel stands alone
  float l = paint(q - ivec2(1, 0)), r = paint(q + ivec2(1, 0)), u = paint(q - ivec2(0, 1)), d = paint(q + ivec2(0, 1));
  if (c != l && c != r && c != u && c != d) c = l == r && l < NONE ? l : u == d && u < NONE ? u : c;
  o = vec4(c, 0, 0, 1);
}
