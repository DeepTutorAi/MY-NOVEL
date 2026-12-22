uniform int uFirst;
out vec3 vWorld;
out vec2 vUv;
flat out float vAlpha;
void main() {
  int i = uFirst + gl_InstanceID / 2;
  float side = gl_InstanceID % 2 == 0 ? -1.0 : 1.0;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vUv = vec2(q.x * 0.6901, 1.0 - q.y * 0.40);
  vec2 s = mat2(0.697, 0.717, -0.717, 0.697) * vec2(q.x * 1.75, (q.y - 0.12) * 0.66);
  vWorld = seat(i, vec3((s.x * 0.88 + 0.07) * side, s.y + 1.28, 0.05 + 0.15 * s.x));
  vAlpha = uWing[i].w;
  gl_Position = project(vWorld);
}
