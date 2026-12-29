#version 300 es
// Standing paper lamps: the five faces of a box that can be seen, one instance a lamp.
uniform vec4 uLamps[4];
uniform vec3 uEye;
uniform vec4 uLens;
uniform float uSide;
out vec3 vOn;
out vec3 vAt;
flat out int vFace;
flat out float vLevel;

const float NEAR = 0.1;
const float FAR = 140.0;

void main() {
  int face = gl_VertexID / 6, corner = gl_VertexID % 6;
  vec2 c = vec2(corner == 1 || corner == 2 || corner == 4 ? 1.0 : -1.0, corner == 2 || corner == 4 || corner == 5 ? 1.0 : -1.0);
  vec3 q = face == 0 ? vec3(c, -1.0) : face == 1 ? vec3(-1.0, c.y, c.x) : face == 2 ? vec3(1.0, c.y, c.x) : face == 3 ? vec3(c.x, 1.0, c.y) : vec3(c, 1.0);
  vFace = face;
  vOn = q * vec3(0.112, 0.33, 0.112);
  vAt = uLamps[gl_InstanceID].xyz + vOn;
  vLevel = uLamps[gl_InstanceID].w;
  vec3 d = vAt - uEye;
  gl_Position = vec4((d.x - d.z * uLens.z) * uLens.x, (uSide * d.y - d.z * uLens.w) * uLens.y, d.z * (FAR + NEAR) / (FAR - NEAR) - 2.0 * FAR * NEAR / (FAR - NEAR), d.z);
  if (vLevel <= 0.0) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}
