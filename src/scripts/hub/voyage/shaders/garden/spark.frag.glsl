in vec2 vQ;
flat in vec3 vTone;
out vec4 oColor;
void main() {
  float r = dot(vQ, vQ);
  if (r > 1.0) discard;
  oColor = vec4(vTone * (exp(-r * 18.0) + 0.09 * exp(-r * 4.0) * (1.0 - r)), 0.0);
}
