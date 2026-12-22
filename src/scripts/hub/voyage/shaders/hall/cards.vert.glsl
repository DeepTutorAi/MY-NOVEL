layout(location = 0) in vec4 aBox;
layout(location = 1) in vec4 aUv;
layout(location = 2) in vec4 aHow;    // sheet, speed, mode, haze
layout(location = 3) in vec4 aMore;   // slot, tilt, brightness, turned round
out vec3 vUv;
out vec2 vPage;
flat out vec4 vHow;
flat out vec4 vMore;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 from = (corner - vec2(0.5, 1.0)) * aBox.zw;
  float c = cos(aMore.y), s = sin(aMore.y);
  vec2 page = aBox.xy + vec2(0.5, 1.0) * aBox.zw + vec2(c * from.x - s * from.y, s * from.x + c * from.y);
  page.y = pageY(page.y, aHow.y);
  vPage = page;
  vUv = vec3(mix(aUv.xy, aUv.zw, corner), aHow.x);
  vHow = aHow;
  vMore = aMore;
  gl_Position = toScreen(page);
}
