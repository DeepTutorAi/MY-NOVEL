in vec2 vUv;
out vec4 oColor;
uniform mat3 uBasis;
uniform vec2 uSpread;
uniform float uFlip;
void main() {
  vec3 dir = normalize(uBasis * vec3((vUv * 2.0 - 1.0) * uSpread, 1.0));
  dir.y *= uFlip;
  oColor = vec4(air(dir), 1.0);
}
