#version 300 es
precision highp float;
in vec2 vUv; out vec4 oColor; uniform sampler2D uSource; uniform vec2 uTexel; uniform float uRadius;
// Points of light out of focus: even discs, a little brighter at the rim.
void main() {
  vec3 s = vec3(0.); float w = 0.; const int N = 56;
  for (int i = 0; i < N; i++) { float r = sqrt((float(i) + .5) / float(N)), a = float(i) * 2.399963; vec3 c = texture(uSource, vUv + vec2(cos(a), sin(a)) * r * uRadius * uTexel).rgb; float k = 1. + 1.4 * dot(c, vec3(.33)) + .45 * smoothstep(.70, 1., r); s += c * k; w += k; }
  oColor = vec4(s / w, 1.);
}
