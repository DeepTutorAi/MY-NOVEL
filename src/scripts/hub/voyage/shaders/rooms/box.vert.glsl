#version 300 es
// Every flat part of the rooms is a strip of four corners: where it begins, and its two edges.
uniform vec3 uFrom[4];
uniform vec3 uAcross[4];
uniform vec3 uUp[4];
uniform vec4 uPlace[4];   // along the wall at the first corner, how far that runs, along the door at the first corner, how far that runs
uniform vec3 uEye;
uniform vec4 uLens;       // screen units per metre at one metre, and the direction of the middle of the picture
uniform float uSide;      // -1 while the floor's mirror picture is drawn
out vec3 vAt;
out vec2 vWall;
out float vPane;
flat out int vPart;

const float NEAR = 0.1;
const float FAR = 140.0;

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  int i = gl_InstanceID;
  vAt = uFrom[i] + uAcross[i] * corner.x + uUp[i] * corner.y;
  vWall = vec2(uPlace[i].x + uPlace[i].y * corner.x, corner.y * length(uUp[i]));
  vPane = uPlace[i].z + uPlace[i].w * corner.x;
  vPart = i;
  vec3 d = vAt - uEye;
  gl_Position = vec4((d.x - d.z * uLens.z) * uLens.x, (uSide * d.y - d.z * uLens.w) * uLens.y, d.z * (FAR + NEAR) / (FAR - NEAR) - 2.0 * FAR * NEAR / (FAR - NEAR), d.z);
}
