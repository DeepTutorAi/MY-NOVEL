layout(location = 0) in vec4 aBox;
layout(location = 1) in vec4 aUv;
layout(location = 2) in vec4 aHow;    // sheet, speed, kind (0 dome, 1 with the moon, 2 without), seed
out vec3 vUv;
out vec2 vAt;
flat out vec4 vBox;
flat out vec4 vHow;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 page = aBox.xy + corner * aBox.zw;
  page.y = pageY(page.y, aHow.y);
  vUv = vec3(mix(aUv.xy, aUv.zw, corner), aHow.x);
  vAt = corner * aBox.zw;
  vBox = aBox;
  vHow = aHow;
  gl_Position = toScreen(page);
}
