in vec2 vUv;
out vec4 oColor;
void main() {
  // The flame, the glass around it and the mist it lights.
  vec2 q = vUv * 2.0 - 1.0;
  float r = length(q);
  float body = length(q * vec2(1.25, 0.8));
  float edge = max(1.0 - r, 0.0);
  float light = 0.85 * exp(-body * body * 7600.0) + 0.105 * exp(-body * 30.0) + edge * edge * 0.040 * exp(-r * 7.0);
  oColor = vec4(uLantern * uFlicker * light, 0.0);
}
