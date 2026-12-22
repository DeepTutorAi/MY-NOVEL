#version 300 es
precision highp float;
out vec4 oColor; uniform vec4 uLevel;
void main() { oColor = uLevel; }
