#version 300 es
precision highp float;
layout(location = 0) in vec4 aAt;    // x, y, distance, size in metres
layout(location = 1) in vec4 aCol;   // colour, strength
uniform float uMirror;
out vec2 vC; out vec3 vCol;
//AIR
//SKY
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float z = aAt.z; vec4 p = vec4(uProj.x * aAt.x, uProj.y * (aAt.y * uMirror - uSunCol.w) + uProj.z * z, z * 1.0004 - 2. * uProj.w, z);
  float want = aAt.w * uProj.y / z * uFrame.y, px = max(want, 1.6 * uFrame.z * .8); // never thinner than a pixel or two
  p.xy += c * px * 3. / uFrame.xy * z; vC = c * 3.; vec3 to = vec3(aAt.x, aAt.y - uSunCol.w, -z);
  vCol = aCol.rgb * aCol.a * min(1., want * want / (px * px) + .12) * exp(-hazeDepth(aAt.y, length(to)) * .8) * uNight.x; gl_Position = p;
}
