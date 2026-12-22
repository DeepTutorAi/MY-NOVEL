#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uSource;
uniform vec3 uShaftAt;    // moon on screen and how much of its light falls through the trees
uniform float uAspect;

// Moonlight through the leaves: the blurred light of the sky, drawn out away from the moon.
void main() {
  vec2 leap = (uShaftAt.xy - vUv) * 0.052;
  vec2 at = vUv + leap * 0.5;
  float shaft = 0.0;
  float weight = 1.0;
  for (int i = 0; i < 14; i++) {
    // Only white light makes shafts: a firefly or a lamp has next to no blue in it.
    shaft += texture(uSource, at).b * weight;
    weight *= 0.88;
    at += leap;
  }
  float away = length((vUv - uShaftAt.xy) * vec2(uAspect, 1.0));
  oColor = vec4(vec3(0.55, 0.74, 1.0) * shaft * uShaftAt.z * exp(-away * 1.9), 1.0);
}
