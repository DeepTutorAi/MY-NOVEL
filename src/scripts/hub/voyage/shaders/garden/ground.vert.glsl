layout(location = 0) in vec2 aAt;
uniform float uReach;
out vec3 vWorld;
void main() {
  float d = 0.5 * pow(uReach, aAt.y);
  float x = (aAt.x - 0.5) * (d * 2.1 * max(1.0, uLens.w / 2.1) + 3.0) + uEye.x;
  float z = uEye.z - d;
  vWorld = vec3(x, ground(vec2(x, z)), z);
  gl_Position = project(vWorld);
}
