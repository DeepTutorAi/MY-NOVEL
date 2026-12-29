#version 300 es
// Light becomes the colours of the screen.
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomGain;
uniform float uTime;

float h1(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 c = texture(uScene, vUv).rgb + texture(uBloom, vUv).rgb * uBloomGain;
  vec2 v = vUv - 0.5;
  c *= (1.0 - 0.544 * dot(v, v)) * 1.02;
  c = clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  float grain = h1(gl_FragCoord.xy + fract(uTime) * 61.0) + h1(gl_FragCoord.xy + 71.7) - 1.0;
  oColor = vec4(pow(c, vec3(1.0 / 2.2)) + grain / 255.0, 1.0);
}
