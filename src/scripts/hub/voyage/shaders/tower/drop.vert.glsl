#version 300 es
precision highp float;
layout(location = 0) in vec4 aDrop;  // centre in css pixels, y down; radius; how far it is drawn out
out vec2 vC; flat out float vR;
//AIR
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vC = c * 1.18; vR = aDrop.z * uFrame.z; vec2 at = (aDrop.xy + c * aDrop.z * vec2(1., aDrop.w) * 1.18) * uFrame.z / uFrame.xy; gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.); }
