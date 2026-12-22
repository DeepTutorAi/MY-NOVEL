#version 300 es
precision highp float;
in vec2 vC; in vec3 vCol; out vec4 oColor;
void main() { float r2 = dot(vC, vC); oColor = vec4(vCol * (exp(-r2 * 1.6) + .05 * exp(-r2 * .32)), 0.); }
