#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uGain;
void main() {
  vec3 c = texture(uSource, vUv).rgb * 4.0;
  c += (texture(uSource, vUv + vec2(uTexel.x, 0.0)).rgb + texture(uSource, vUv - vec2(uTexel.x, 0.0)).rgb) * 2.0;
  c += (texture(uSource, vUv + vec2(0.0, uTexel.y)).rgb + texture(uSource, vUv - vec2(0.0, uTexel.y)).rgb) * 2.0;
  c += texture(uSource, vUv + uTexel).rgb + texture(uSource, vUv - uTexel).rgb;
  c += texture(uSource, vUv + vec2(uTexel.x, -uTexel.y)).rgb + texture(uSource, vUv + vec2(-uTexel.x, uTexel.y)).rgb;
  oColor = vec4(c / 16.0 * uGain, 1.0);
}
