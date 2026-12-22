#version 300 es
precision mediump float;
out vec4 oColor;
// Behind the page's opaque panels nothing needs drawing.
void main() { oColor = vec4(0.); }
