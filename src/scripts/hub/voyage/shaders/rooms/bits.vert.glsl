#version 300 es
// What moves in the air, as cards that turn: petals, leaves, snow, dragonflies, flakes of gold leaf, paper lanterns,
// and birds, whose two wings are a card each. KIND in rooms-air.ts names them.
layout(location = 0) in vec4 aAt;     // place, size in metres
layout(location = 1) in vec4 aTurn;   // turn in the picture, tilt out of it (a bird: angle of its wings), kind, opacity
layout(location = 2) in vec4 aMore;   // two numbers of its own (a bird: which wing), light, nothing yet
uniform vec3 uEye;
uniform vec4 uLens;
out vec2 vOn;
out vec3 vAt;
flat out vec4 vSelf;
flat out float vFace;
flat out float vLight;

const float NEAR = 0.1;
const float FAR = 140.0;

void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  int kind = int(aTurn.z);
  float co = cos(aTurn.x), si = sin(aTurn.x);
  vOn = c;
  vFace = cos(aTurn.y);
  vec2 q = c;
  if (kind == 6) {
    // The bird heads along x; its wings go up and down together, the nearer one a little lower.
    float u = (c.x * 0.5 + 0.5) * aMore.x;
    vOn = vec2(u, c.y);
    q = vec2(c.y, abs(u) * sin(aTurn.y) - u * 0.34 * cos(aTurn.y));
  } else if (kind == 1) q = vec2(c.y, c.x * 0.62);
  else if (kind == 4) q = c * 3.2;
  else q.y *= mix(0.25, 1.0, abs(vFace));
  vec3 at = aAt.xyz + vec3(mat2(co, si, -si, co) * q * aAt.w, 0.0);
  vAt = aAt.xyz;
  vSelf = vec4(aTurn.z, aTurn.w, aMore.xy);
  vLight = aMore.z;
  vec3 d = at - uEye;
  gl_Position = vec4((d.x - d.z * uLens.z) * uLens.x, (d.y - d.z * uLens.w) * uLens.y, d.z * (FAR + NEAR) / (FAR - NEAR) - 2.0 * FAR * NEAR / (FAR - NEAR), d.z);
}
