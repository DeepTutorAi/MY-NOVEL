#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uFloor;    // light below this is a surface, not a source

vec3 tap(vec2 o) {
  vec3 c = texture(uSource, vUv + o * uTexel).rgb;
  if (uFloor <= 0.0) return c;
  float peak = max(c.r, max(c.g, c.b));
  float keep = clamp((peak - uFloor) / (0.7 * uFloor), 0.0, 1.0);
  // Weighing by brightness keeps a single bright texel from flickering as the boat moves.
  return c * keep * keep / (1.0 + 0.12 * peak);
}

void main() {
  vec3 c = tap(vec2(0.0)) * 0.25;
  c += (tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0))) * 0.125;
  c += (tap(vec2(-2.0, 0.0)) + tap(vec2(2.0, 0.0)) + tap(vec2(0.0, -2.0)) + tap(vec2(0.0, 2.0))) * 0.0625;
  oColor = vec4(c, 1.0);
}
