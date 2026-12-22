#version 300 es
precision highp float;
uniform vec4 uAt;      // centre x, foot y, distance, width
uniform vec4 uSize;    // height, share of the picture below the foot, turned round, how green its foliage is
uniform float uMirror;
out vec2 vUvp; out vec3 vPos; flat out float vGreen;
//AIR
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); float x = uAt.x + (c.x - .5) * uAt.w, y = uAt.y + (c.y - uSize.y) * uSize.x, z = uAt.z;
  vGreen = uSize.w; vPos = vec3(x, y, -z); vUvp = vec2(uSize.z > .5 ? 1. - c.x : c.x, c.y);
  gl_Position = vec4(uProj.x * x, uProj.y * (y * uMirror - uSunCol.w) + uProj.z * z, z * 1.0004 - 2. * uProj.w, z);
}
