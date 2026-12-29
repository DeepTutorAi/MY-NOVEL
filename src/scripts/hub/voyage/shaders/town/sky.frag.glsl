// Four flat tones with a checkered seam, stars, the moon of the date, the low sun, clouds.
uniform sampler2D uCloud;
/** Rows of the first and the last tone, the cloud picture's shift, 1 with clouds. */
uniform ivec4 uBand;
uniform vec4 uTones;
/** Centre, radius and phase; radius 0 for none. */
uniform vec4 uMoon, uSun;
/** How many stars show, 0 to 1. */
uniform float uStars;
uniform vec4 uInk; // white, mist, cream, amber

void main() {
  ivec2 p = at();
  float t = (float(p.y) - float(uBand.x)) / float(uBand.y - uBand.x) * 3.2 + bayer(p) * .5;
  int b = clamp(int(floor(t)), 0, 3);
  float c = uTones[b];
  float r = h1(vec2(p) + 7.);
  float dens = (.0045 * smoothstep(float(uBand.y) - 10., float(uBand.y) - 110., float(p.y)) + .0008) * uStars;
  if (r < dens && p.y < uBand.y - 14) {
    float own = fract(r / max(dens, 1e-6) * 17.);
    if (fract(own * 3.1 + uT * (.05 + .12 * own)) < .94) c = own < .45 ? uInk.x : uInk.y;
  }
  if (uStars > .5) {
    // now and then a shooting star, short and thin
    float q = floor(uT / 41.), s = fract(uT / 41.) * 41.;
    vec2 a = vec2(170. + 210. * h1(vec2(q, 3.)), float(uBand.x) + 24. * h1(vec2(q, 9.)));
    float k = float(p.x) - a.x + s * 80., y = float(p.y) - a.y - s * 30.;
    if (s < .8 && k > 0. && k < 14. && abs(y + k * .38) < .6) c = uInk.x;
  }
  if (uSun.z > 0.) {
    float d = length(vec2(p) + .5 - uSun.xy);
    if (d < uSun.z) c = uInk.z;
    else if (d < uSun.z + 3. && ((p.x + p.y) & 1) == 0) c = uInk.w;
  }
  if (uMoon.z > 0.) {
    vec2 m = (vec2(p) + .5 - uMoon.xy) / uMoon.z;
    m = mat2(.94, -.34, .34, .94) * m;
    if (dot(m, m) < 1.) {
      float edge = cos(6.2832 * uMoon.w) * sqrt(1. - m.y * m.y);
      bool lit = uMoon.w < .5 ? m.x > edge : m.x < -edge;
      if (lit) c = length(m - vec2(-.25, -.2)) < .24 || length(m - vec2(.3, .28)) < .2 || length(m - vec2(-.05, .5)) < .13 ? uInk.y : uInk.x;
    }
  }
  if (uBand.w == 1) {
    ivec2 z = textureSize(uCloud, 0);
    ivec2 e = ivec2(((p.x + uBand.z) % z.x + z.x) % z.x, p.y);
    if (e.y >= 0 && e.y < z.y) {
      float v = texelFetch(uCloud, e, 0).r;
      if (v < NONE) c = v;
    }
  }
  o = vec4(c, 0, 0, 1);
}
