#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
//AIR
void main() {
  vec2 p = vUv * 2. - 1.; float r2 = min(dot(p, p), 1.); // beyond the rim: the horizon again
  p *= dot(p, p) > 1. ? inversesqrt(dot(p, p)) : 1.;
  oColor = vec4(skyBase(vec3(2. * p.x, 1. - r2, 2. * p.y) / (1. + r2)), 1.);
}
