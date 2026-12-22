#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uSource;
void main() { oColor = texture(uSource, vUv); }
