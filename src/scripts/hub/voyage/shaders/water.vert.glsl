uniform mat4 uView;
out vec3 vAt;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vAt = vec3(uEye.x + mix(-420.0, 420.0, c.x), 0.0, uEye.z + mix(2.0, -600.0, c.y));
  gl_Position = uView * vec4(vAt, 1.0);
}
