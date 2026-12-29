// Still water under a line: what stands above it, upside down, darker and broken into slow dashes.
uniform sampler2D uAbove, uSky;
/** First row of the water, rows between it and what it mirrors, left and right end. */
uniform ivec4 uWater;
uniform float uDark[32];
uniform vec3 uGlint;
/** 1 for ice: a still mirror with a few long scratches. */
uniform int uIce;

float seen(ivec2 q) {
  ivec2 z = textureSize(uAbove, 0);
  ivec2 g = ivec2(clamp(q.x - uOrg.x, 0, z.x - 1), clamp(uH - 1 - (q.y - uOrg.y), 0, z.y - 1));
  float v = texelFetch(uAbove, g, 0).r;
  return v < NONE ? v : texelFetch(uSky, g, 0).r;
}

void main() {
  ivec2 p = at();
  ivec2 g = ivec2(gl_FragCoord.xy);
  if (p.y < uWater.x || p.x < uWater.z || p.x > uWater.w) {
    float v = texelFetch(uAbove, g, 0).r;
    if (v >= NONE) discard;
    o = vec4(v, 0, 0, 1);
    return;
  }
  int d = p.y - uWater.x;
  float y = float(p.y);
  int off = uIce == 1 ? 0 : int(round(sin(y * 1.7 + uT * .9) * (1. + float(d) * .07)));
  float c = uDark[ix(seen(ivec2(p.x + off, max(uOrg.y, uWater.x - uWater.y - int(float(d) * 1.15)))))];
  float span = 23. + mod(y * 7., 19.);
  if (uIce == 1 && mod(y, 5.) > 0.) { o = vec4(c, 0, 0, 1); return; }
  float x = float(p.x) + y * 37. + (uIce == 1 ? 0. : floor(uT * (1. + mod(y, 3.) * .4)));
  float on = h1(vec2(floor(x / span), y));
  float run = mod(x, span);
  if (on > .62 && run < 3. + 7. * fract(on * 31.)) c = on > .9 ? uGlint.y : on > .76 ? uGlint.x : uGlint.z;
  o = vec4(c, 0, 0, 1);
}
