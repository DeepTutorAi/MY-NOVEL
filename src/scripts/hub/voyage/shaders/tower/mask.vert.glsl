#version 300 es
precision highp float;
layout(location = 0) in vec4 aBox;   // left, top, right, bottom in css pixels
//AIR
void main() { vec2 c = mix(aBox.xy, aBox.zw, vec2(gl_VertexID & 1, gl_VertexID >> 1)) * uFrame.z / uFrame.xy; gl_Position = vec4(c.x * 2. - 1., 1. - c.y * 2., -1., 1.); }
