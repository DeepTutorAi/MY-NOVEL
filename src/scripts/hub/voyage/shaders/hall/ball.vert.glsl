// The great armillary: real rings, so they can turn.
layout(location = 0) in vec4 aPoint;   // place in radii, part (0 the frame, 1 the sphere, 2 the sun) and place across the band
layout(location = 1) in vec4 aFace;    // normal, distance along the ring
uniform mat3 uTurn[3];
uniform vec4 uBall;                    // middle on the page, radius, spare
out vec3 vNormal;
out vec3 vAt;
flat out float vPart;
out float vAlong;
out float vAcross;
void main() {
  mat3 turn = uTurn[int(aPoint.w)];
  vAcross = fract(aPoint.w) * 2.0;
  vec3 p = turn * aPoint.xyz;
  vNormal = turn * aFace.xyz;
  vAt = p;
  vPart = floor(aPoint.w);
  vAlong = aFace.w;
  // The reader's eye is some ten radii away.
  float near = 7.4 / (7.4 - p.z);
  gl_Position = vec4(p.x * near / 1.12, p.y * near / 1.12, -p.z * 0.4, 1.0);
}
