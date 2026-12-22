uniform vec4 uBall;
out vec2 vUv;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vUv = corner;
  gl_Position = toScreen(uBall.xy + (corner * vec2(2.0, -2.0) + vec2(-1.0, 1.0)) * uBall.z * 1.12);
}
