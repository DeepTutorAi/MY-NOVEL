#version 300 es
// The open country behind the last doors, painted once by land.mjs: Fuji before sunrise over a sea of cloud.
precision highp float; uniform vec2 uSize; out vec4 o; const float uTime = 0.;
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 11.3; a *= .5; } return s; }
// ---- the open country behind the last doors ----
float ridge(float x, float s) { return fbm(vec2(x * 1.1 + s, s)) * .6 + fbm(vec2(x * 3.7 + s, s + 4.)) * .25; }
vec3 outside(vec3 rd) {
  float el = rd.y / rd.z, x = rd.x / rd.z; float up = clamp((el + .02) / .55, 0., 1.);
  vec3 c = mix(vec3(1.0, .60, .36), vec3(.78, .36, .40), smoothstep(0., .16, up)); c = mix(c, vec3(.27, .20, .43), smoothstep(.10, .42, up)); c = mix(c, vec3(.045, .065, .19), smoothstep(.36, 1., up)); float sun = exp(-(pow((x + .22) / .5, 2.) + pow((el - .0) / .09, 2.))); c += vec3(1., .62, .30) * .55 * sun;
  float cl = fbm(vec2(x * 2.2 + uTime * .004, el * 15.)); c = mix(c, vec3(1., .62, .50) * (.55 + .4 * sun), smoothstep(.52, .74, cl) * exp(-pow((el - .13) / .09, 2.)) * .55);
  vec2 st = floor(vec2(x, el) * 260.); float star = step(.9975, h1(st)) * smoothstep(.22, .45, el); c += star * .7 * h1(st + 3.) * (0.6 + .4 * sin(uTime * 1.3 + h1(st) * 40.));
  // Fuji
  float fx = x - .10, ax = abs(fx); float top = .245 - .010 * smoothstep(.030, .0, ax) * (1. + .5 * sin(fx * 160.)); float slope = .245 * exp(-max(ax - .022, 0.) * 4.4) + .010 * (fbm(vec2(fx * 40., 1.)) - .5) * smoothstep(.02, .2, ax); float hh = min(slope, top) - .006; float m = smoothstep(.0012, -.0012, el - hh);
  if (m > 0.) { float gully = fbm(vec2(atan(fx, .30 - el) * 26., el * 5.)); float lit = clamp(.5 - fx * 5.5 + (gully - .5) * 1.6, 0., 1.); float snow = smoothstep(.0, .035, el - .130 - .075 * (gully - .42) - .05 * fbm(vec2(fx * 60., 2.))); vec3 rock = mix(vec3(.115, .095, .20), vec3(.44, .20, .24), lit * .75); vec3 sn = mix(vec3(.34, .36, .60), vec3(1., .74, .64), lit); vec3 f = mix(rock, sn, snow); f = mix(f, vec3(.80, .46, .44), smoothstep(.12, .0, el) * .62); c = mix(c, f, m); }
  // Sea of cloud and near hills
  float sea = .034 + .018 * (fbm(vec2(x * 3.4 - uTime * .006, 3.)) - .5) + .012 * (fbm(vec2(x * 11. + uTime * .01, 7.)) - .5); float w = smoothstep(.020, -.012, el - sea); vec3 mist = mix(vec3(.98, .66, .54), vec3(.42, .36, .58), smoothstep(.03, -.20, el)); mist *= .86 + .28 * fbm(vec2(x * 5. / (0.12 + abs(el - .06)), el * 26.)); c = mix(c, mist, w * .96);
  for (int i = 0; i < 3; i++) { float fi = float(i); float r = -.045 - fi * .068 + .085 * (ridge(x * (1.5 - fi * .25) + fi * 5., fi * 3.) - .42) + .010 * fbm(vec2(x * 60., fi)); float k = smoothstep(.0015, -.0015, el - r); vec3 hill = mix(vec3(.42, .32, .50), vec3(.055, .055, .115), (fi + 1.) / 3.); hill = mix(hill, mist * .9, smoothstep(.0, -.075, el - r) * (.80 - fi * .22)); c = mix(c, hill, k); }
  return c;
}

const float RANGE = 1.8; // the brightest light the picture can hold
void main() {
  vec2 p = gl_FragCoord.xy / uSize;
  vec3 c = pow(clamp(outside(vec3((p.x - .5) * 2.2, p.y * 1.1 - .36, 1.)) / RANGE, 0., 1.), vec3(1. / 2.2));
  float grain = h1(gl_FragCoord.xy) + h1(gl_FragCoord.xy + 71.7) - 1.;
  o = vec4(c + grain / 255., 1.);
}
