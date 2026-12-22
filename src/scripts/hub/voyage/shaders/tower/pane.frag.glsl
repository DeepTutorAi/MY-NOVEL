#version 300 es
precision highp float;
in vec2 vUv; out vec4 oColor;
uniform sampler2D uScene, uBloom, uDisc, uWide; // sharp, its glow, lamps as discs, very soft
uniform sampler2D uMist;                        // how much of the breath is back where the hand has been
uniform sampler2D uBreath;                      // where breath gathers on the pane; its patches
uniform sampler2D uNoise;
uniform vec4 uTouch;                            // glow of bloom, sunbeams' source on the window (css pixels), how deep in the cloud deck
uniform float uRise;                            // how far the lift has sunk, css pixels
uniform vec4 uClear;                            // breath gives way to the figure in the windows: distance from the middle, height, half its size (css pixels); strength
//AIR
//FINISH
// The finest beads: a jittered field of tiny lenses; returns slope and body.
vec3 beads(vec2 p, float fill) {
  vec2 id = floor(p), f = fract(p); vec3 best = vec3(0.);
  for (int i = 0; i < 9; i++) { vec2 g = vec2(i % 3 - 1, i / 3 - 1), r = hash22(id + g), o = (g + .5 + (hash22(id + g + 17.) - .5) * .8 - f) / (.22 + .34 * r.y); float b = (1. - dot(o, o)) * step(r.x, fill); best = mix(best, vec3(-o, b), step(best.z, b)); }
  return vec3(best.xy, sqrt(max(best.z, 0.)));
}
void main() {
  vec2 frag = gl_FragCoord.xy, px = frag / uFrame.z; vec3 sharp = texture(uScene, vUv).rgb; vec4 b0 = texture(uBreath, vUv);
  float fill = texture(uMist, vUv).r, patch0 = texture(uNoise, px * .011).r * .55 + texture(uNoise, px * .043).g * .45, base = b0.r * uPlay.z * (.55 + .9 * smoothstep(.30, .62, b0.g));
  vec2 off = vec2(abs(px.x - uFrame.x / uFrame.z * .5) - uClear.x, (uFrame.y / uFrame.z - px.y - uClear.y) * .6) / uClear.z; base *= 1. - uClear.w * smoothstep(2.1, .9, length(off));
  // The wiped edge is torn, not cut: breath comes back in patches, with beads left standing in between.
  float torn = smoothstep(.22, .78, patch0), m = clamp(base, 0., 1.) * smoothstep(torn * .62, torn * .62 + .34, fill), edge = clamp(base * 1.6, 0., 1.) * smoothstep(.02, .30, fill) * smoothstep(.98, .45, fill);
  vec3 c = sharp;
  if (m + edge > .012) {
    vec3 disc = texture(uDisc, vUv).rgb, wide = texture(uWide, vUv).rgb; c = mix(c, disc, smoothstep(.02, .55, m)); c = mix(c, disc * .74 + wide * .34 + .10 * (wide + .012), smoothstep(.25, 1., m) * .85);
    c = max(mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1. + .40 * smoothstep(.2, .9, m)), 0.); // a disc has the colour of its lamp
    float grain = smoothstep(.08, .6, m); vec3 b1 = beads(px / 2.7, .95 * smoothstep(0., .35, m + edge * .30)), b2 = beads(px / 6.7 + 9.3, .55 * smoothstep(.3, .9, m) + .30 * edge), b = b2.z > 0. ? b2 : b1;
    vec3 lens = mix(texture(uDisc, vUv - b.xy * 26. * uFrame.z / uFrame.xy).rgb, textureLod(uScene, vUv - b.xy * 34. * uFrame.z / uFrame.xy, 0.).rgb, edge * .8);
    float seen = smoothstep(0., .55, b.z) * max(grain, edge * .9); c = mix(c, mix(c, lens, .60) * (1. + .36 * (b.y * .7 - .10) * b.z) + wide * .30 * smoothstep(.75, .2, b.z) * max(-b.y, 0.) + (wide * .8 + .012) * smoothstep(.34, .10, length(b.xy - vec2(-.32, .42))) * edge, seen);
    c *= 1. - .10 * grain * (1. - smoothstep(0., .4, b.z));
  }
  // Inside the deck the cloud itself goes by, upwards, as the lift sinks through it.
  if (uTouch.w > .004) { vec2 q = vec2(px.x, px.y - uRise) * vec2(.0006, .0011); float n = texture(uNoise, q).r * .72 + texture(uNoise, q * 2.3 + .4).g * .28; c *= 1. + uTouch.w * (smoothstep(.28, .74, n) * .9 - .42); }
  c += texture(uBloom, vUv).rgb * uTouch.x;
  // Sunbeams through the gaps of the clouds.
  if (uPlay.x > .004) {
    vec2 q = vec2(px.x, uFrame.y / uFrame.z - px.y) - uTouch.yz; float turn = atan(q.x, q.y), far = length(q); float s = texture(uNoise, vec2(turn * 1.9 + uSun.w * .0012, .31)).r * .6 + texture(uNoise, vec2(turn * 5.3 - uSun.w * .0019, .67)).g * .4;
    c += (uSunCol.rgb * .055 + uHaze.rgb * .22) * smoothstep(.44, .68, s) * uPlay.x * smoothstep(2600., 700., far) * (.55 + .45 * texture(uNoise, px * .0009 + uSun.w * .0008).r) * smoothstep(0., .22, vUv.y);
  }
  if (uHorizon.w > .01) { // rain falls outside, out of focus
    vec2 q = vec2(px.x + px.y * .09, px.y * .10 + uSun.w * 62.); float r = 0.; for (int i = 0; i < 2; i++) { vec2 g = q * (i == 0 ? vec2(.16, .22) : vec2(.09, .13)) + float(i) * 13.; vec2 id = floor(g), f = fract(g); float h = hash2(id); r += step(.80, h) * smoothstep(.5, .0, abs(f.x - .5) * 9.) * smoothstep(0., .5, f.y) * smoothstep(1., .5, f.y) * (i == 0 ? .5 : 1.); }
    c += (texture(uWide, vUv).rgb * .55 + .008) * r * uHorizon.w * .55;
  }
  oColor = vec4(finish(c, frag), 1.);
}
