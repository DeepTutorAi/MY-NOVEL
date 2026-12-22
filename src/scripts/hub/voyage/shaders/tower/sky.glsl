// The sky as a table: the hemisphere folded into a square, its horizon on the inscribed circle's rim.
uniform sampler2D uSky;
vec3 sky(vec3 d) { return texture(uSky, d.xz / (1. + max(d.y, 0.)) * .5 + .5).rgb; }
vec3 horizonCol(vec3 d) { return sky(vec3(normalize(d.xz + 1e-5), 0.).xzy); }
vec3 hazeCol(vec3 d) {
  float mu = max(dot(normalize(d.xz + 1e-5), normalize(uSun.xz)), 0.);
  return uHaze.rgb + uHazeSun.rgb * (.10 * mu * mu + .90 * pow(mu, 26.)) + vec3(.20, .24, .40) * uDome.w;
}
// Optical depth of the air from the eye to a point at height y, dist metres away.
float hazeDepth(float y, float dist) {
  float eye = uSunCol.w, H = uFog.y, a = exp(-max(eye, 0.) / H), b = exp(-max(y, 0.) / H), dy = y - eye;
  float mean = abs(dy) < 1. ? a : (a - b) * H / dy, lo = min(y, eye), hi = max(y, eye);
  // From above, the deck hides what lies under it; within it the view closes on all sides, and opens at once when the lift comes out below.
  float inside = eye > uHazeSun.w && hi - lo > 1. ? max(0., min(hi, uHazeSun.w) - max(lo, uHaze.w)) / (hi - lo) : 0.; inside = max(inside, uMiddle.w);
  return dist * (uFog.x * mean + uFog.z * exp(-max(lo, 0.) / 26.) * 26. / (26. + hi - lo) + uFog.w * inside);
}
vec3 throughAir(vec3 c, vec3 d, float y, float dist) {
  return mix(c, mix(hazeCol(d), horizonCol(d), smoothstep(900., 7500., dist)), 1. - exp(-hazeDepth(y, dist)));
}
// One bad pixel would spread through every blur.
vec3 sound(vec3 c) { return c.r + c.g + c.b < 1e3 ? max(c, 0.) : vec3(0.); }
