#version 300 es
precision highp float;
flat out float vSide;
//AIR
const float REACH = 96.;   // css pixels from the window's edge that the frame needs
void main() { vec2 c = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1); vSide = gl_InstanceID == 0 ? 0. : 1.; float w = REACH * uFrame.z / uFrame.x * 2.; gl_Position = vec4(gl_InstanceID == 0 ? -1. + c.x * w : 1. - c.x * w, c.y * 2. - 1., 0., 1.); }
