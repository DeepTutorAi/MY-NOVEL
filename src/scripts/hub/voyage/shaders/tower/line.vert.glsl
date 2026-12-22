#version 300 es
precision highp float;
layout(location = 0) in vec4 aEnds;  // css pixels, y down
layout(location = 1) in vec4 aInk;   // colour, width in css pixels; negative: a light, not a thing
out float vAcross; flat out vec4 vInk;
//AIR
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1), d = normalize(aEnds.zw - aEnds.xy + 1e-4), n = vec2(-d.y, d.x); float w = abs(aInk.a) * uFrame.z, r = w * .5 + 1.;
  vec2 at = mix(aEnds.xy, aEnds.zw, c.y) * uFrame.z + d * (c.y * 2. - 1.) * .4 + n * (c.x * 2. - 1.) * r; vAcross = (c.x * 2. - 1.) * r; vInk = vec4(aInk.rgb, aInk.a < 0. ? -w : w); gl_Position = vec4(at.x / uFrame.x * 2. - 1., 1. - at.y / uFrame.y * 2., 0., 1.);
}
