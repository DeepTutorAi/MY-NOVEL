// Stars and the threads between them. A thread has two ends; a star has both ends in one place.
layout(location = 0) in vec4 aEnds;    // css px of the window
layout(location = 1) in vec4 aColor;   // light, and radius in css px
out vec2 vPlace;
out vec4 vColor;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0, d = aEnds.zw - aEnds.xy;
  float len = length(d), star = len < 0.01 ? 1.0 : 0.0, reach = star > 0.5 ? 7.0 : 2.4;
  d = star > 0.5 ? vec2(1.0, 0.0) : d / len;
  float r = max(aColor.w, 0.5 / uView.z);
  vec2 p = mix(aEnds.xy, aEnds.zw, q.x * 0.5 + 0.5) + (star > 0.5 ? q * r * reach : vec2(-d.y, d.x) * q.y * r * reach);
  vPlace = star > 0.5 ? q * reach : vec2(0.0, q.y * reach);
  vColor = vec4(aColor.rgb, star * 0.07);
  gl_Position = onScreen(p);
}
