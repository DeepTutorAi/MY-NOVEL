#version 300 es
precision highp float;
in vec2 vUv; out vec4 oColor; uniform sampler2D uSource; uniform vec2 uTexel;
// A quarter of the size, with lamps kept brighter than walls so that each opens into a disc of its own, in its own colour.
void main() {
  vec3 s = vec3(0.); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec3 c = texture(uSource, vUv + (vec2(x, y) * 2. - 1.) * uTexel).rgb; float peak = max(c.r, max(c.g, c.b)); c *= min(1., 1.5 / max(peak, 1e-4)); s += c * (1. + 3. * smoothstep(.28, 1.2, peak)); }
  oColor = vec4(s * .25, 1.);
}
