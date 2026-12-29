#version 300 es
layout(location = 0) in vec4 aBox;
layout(location = 1) in vec4 aInk;
uniform ivec2 uOrg;
uniform vec2 uSize;
out vec2 vAt;
flat out vec4 vInk;
flat out vec2 vSpan;

void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 p = floor(aBox.xy + .5) - vec2(uOrg) + q * aBox.zw;
  vAt = q * aBox.zw;
  vInk = aInk;
  vSpan = aBox.zw;
  gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0, 1);
}
