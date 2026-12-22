#version 300 es
precision highp float;
flat in float vSide; out vec4 oColor;
uniform sampler2D uScene, uDisc, uWide;
uniform vec4 uCar;         // what runs on the cables: height on the window in css pixels, side, 1 a lift and 2 a counterweight, its light
uniform float uTravel;     // how far the lift has come down, in css pixels of its own wall
//AIR
//FINISH
// The lift's corner seen from inside: a slim steel post with its glazing seal, the edge of the pane, fittings that hold it; outside, running cables and a sliver of the own tower.
vec4 over(vec4 a, vec4 b) { return b + a * (1. - b.a); }
vec4 bar(float x, float at, float half0, float soft, vec3 left, vec3 mid, vec3 right) { // a round bar, lit from both sides
  float d = (x - at) / half0, a = clamp((1. - abs(d)) * half0 * uFrame.z / soft + .5, 0., 1.), n = clamp(d, -1., 1.); return vec4(mid * (1. - n * n) * .8 + left * pow(max(-n, 0.), 3.) + right * pow(max(n, 0.), 3.) + mid * .15, 1.) * a;
}
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  vec2 px = gl_FragCoord.xy / uFrame.z; float w = uFrame.x / uFrame.z, h = uFrame.y / uFrame.z, y = h - px.y, x = vSide < .5 ? px.x : w - px.x, v = px.y / h; bool left = vSide < .5;
  vec3 out1 = texture(uWide, vec2(left ? .05 : .95, v)).rgb, out2 = texture(uWide, vec2(left ? .24 : .76, v)).rgb; vec3 dome = uDome.rgb; vec4 c = vec4(0.);
  // The own tower in steep perspective. At this slant its glass is a mirror: the view again, folded over, cut by storeys and seams.
  float edge = 15.;
  if (x < edge + 1.) {
    float a = clamp((edge - x) * uFrame.z + .5, 0., 1.), deep = 1. - x / edge, storey = ((y - h * (1. - uFrame.w)) * (1. + x * .45 / (w * .5 - x)) + uTravel) / 132., f = fract(storey), id = floor(storey), s = 1. / 132.;
    float slab = smoothstep(0., s * 1.5, f) * smoothstep(.075 + s, .075, f), seam = smoothstep(s * 1.2, 0., abs(f - .55)), fold = edge + (edge - x) * 7. + 3. * hash1(id); vec2 at = vec2((left ? fold : w - fold) / w, v);
    vec3 view = mix(texture(uScene, at).rgb, texture(uDisc, at).rgb, .55), body = view * mix(.40, .72, deep) + vec3(1., .60, .28) * step(.66, hash1(id + (left ? 3. : 11.))) * .05 * uNight.z * smoothstep(1.02, .12, f);
    c = vec4(mix(body, dome * .16 + view * .20, max(slab, seam * .6)) + out2 * .5 * smoothstep(1.6, .2, abs(x - edge + 1.)), 1.) * a;
  }
  // Two running cables, and now and then what hangs on them.
  if (uCar.z > .5 && (uCar.y < 0.) == left) {
    vec2 q = vec2(x - 63., y - uCar.x);
    if (uCar.z < 1.5) { float d = box(q, vec2(15., 27.), 6.), a = clamp(.5 - d * .7, 0., 1.), glass = smoothstep(-2., -4., d) * step(abs(q.y + 2.), 19.), floor0 = smoothstep(15., 19., q.y); vec3 lamp = vec3(1., .66, .34) * uCar.w * (.26 + .5 * smoothstep(2., -20., q.y) + .1 * floor0);
      vec2 who = q - vec2(q.x < .5 ? -5. : 6., q.x < .5 ? -4. : -1.); lamp *= 1. - .82 * smoothstep(.7, -.7, min(length(who) - 2.3, box(who - vec2(0., 12.6), vec2(3.3, 9.6), 3.))); // two people
       c = over(c, vec4(mix(dome * .22 + out2 * .30 + out1 * .12, lamp + out1 * .3, glass * (1. - .5 * smoothstep(1.1, .3, abs(abs(q.x) - 5.)))), 1.) * a * .94); }
    else { float d = box(q, vec2(7., 34.), 2.), a = clamp(.5 - d * .7, 0., 1.); c = over(c, vec4(dome * .16 + out1 * .10 + out2 * .30 * smoothstep(3., 7., q.x) - .02 * step(.86, fract(q.y / 9.)) * dome, 1.) * a * .92); }
  }
  c = over(c, bar(x, 60., .9, 1.6, dome * .25, out1 * .30, out2 * .6) * .72); c = over(c, bar(x, 66., .9, 1.6, dome * .25, out1 * .30, out2 * .6) * .72);
  // Post, seal, pane edge.
  float post = 31.; vec3 inner = out2 * 1.15 + dome * .05;
  c = over(c, bar(x, post, 6.5, 1., out1 * .7 + dome * .2, dome * .16 + out1 * .10, inner + vec3(1., .66, .38) * (.04 + .14 * uNight.x)));
  c = over(c, vec4(vec3(.004, .005, .008), 1.) * clamp(1.4 - abs(x - post - 8.6), 0., 1.) * .9);
  float rim = clamp(1.2 - abs(x - post - 11.4), 0., 1.); c = over(c, vec4((out2 * vec3(.55, .95, .85) * 1.1 + vec3(.004, .012, .011)) * rim, rim * .75));
  // Fittings that hold the pane.
  float fy = mod(y + 90., 305.) - 152.; vec2 q = vec2(x - post - 20., fy); float l = length(q), disc = clamp((6. - l) * uFrame.z, 0., 1.); vec3 cap = dome * .16 + out2 * .35 + (out2 * 1.2 + dome * .3) * smoothstep(4., 5.6, l) * max(dot(q / max(l, .01), vec2(.6, -.8)), 0.); cap *= 1. - .6 * smoothstep(1.3, .8, abs(q.x + q.y) * .7) * step(l, 2.9);
  c = over(c, bar(fy, 0., 2.1, 1., inner, dome * .15, out1 * .7) * step(post, x) * step(x, post + 18.)); c = over(c, vec4(cap, 1.) * disc);
  if (c.a < .004) discard;
  oColor = vec4(finish(c.rgb / c.a, gl_FragCoord.xy) * c.a, c.a);
}
