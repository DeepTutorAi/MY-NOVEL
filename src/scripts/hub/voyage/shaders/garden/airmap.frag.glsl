in vec2 vUv;
out vec4 oColor;
void main() {
  vec2 px = vec2(vUv.x * uLens.w, 1.0 - vUv.y);
  vec3 dir = normalize(vec3((px.x - uLens.y) / uLens.x, (uLens.z - px.y) / uLens.x, -1.0));
  oColor = vec4(airColour(dir), 1.0);
}
