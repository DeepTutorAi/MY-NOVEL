#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uScene;   // alpha: how much of the open sky is seen
uniform vec3 uFrom;         // the moon on the screen, aspect
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 d = uFrom.xy - vUv;
  vec2 wide = vec2(uFrom.z, 1.0);
  float j = hash(gl_FragCoord.xy);
  float sum = 0.0;
  float all = 0.0;
  for (int i = 0; i < 24; i++) {
    float t = (float(i) + j) / 24.0;
    vec2 q = vUv + d * t;
    float k = 1.0 - t * 0.55;
    float a = textureLod(uScene, clamp(q, 0.0, 1.0), 0.0).a;
    sum += a * a * k * exp(-length((q - uFrom.xy) * wide) * 2.1);
    all += k;
  }
  sum /= all;
  oColor = vec4(vec3(sum * sum * 1.6), 1.0);
}
