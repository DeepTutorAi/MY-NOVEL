// The fixed stars: a place on the sky (shares of the window) and how bright each is.
layout(location = 0) in vec4 aStar;    // x, y, brightness, colour
uniform vec4 uNight;    // how many stars show, haze, veil, spare
out vec2 vPlace;
out vec4 vColor;
void main() {
  float id = float(gl_InstanceID), time = uView.w, mag = aStar.z;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec2 p = vec2(aStar.x * uView.x, (aStar.y * 1.75 - uPage.x / max(1.0, uPage.y) * 0.62) * uView.y);
  float r = 0.42 + 0.75 * mag, twinkle = 0.8 + 0.2 * sin(time * (0.6 + 2.0 * h1(id + 90.0)) + id);
  vec3 color = aStar.w < 0.6 ? vec3(0.80, 0.89, 1.0) : aStar.w < 0.85 ? vec3(1.0, 0.93, 0.80) : vec3(1.0, 0.74, 0.52);
  float above = 1.0 - smoothstep(-60.0, 0.0, p.y - uPage.w);
  vColor = vec4(color * (0.10 + 1.5 * mag) * twinkle * above * uNight.x, 0.0);
  vPlace = q * 3.0;
  gl_Position = onScreen(p + q * r * 3.0);
}
