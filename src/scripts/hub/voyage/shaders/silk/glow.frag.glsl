// A soft round light: stars, dust, and with a long middle the threads between stars.
in vec2 vPlace;
in vec4 vColor;
out vec4 oColor;
void main() {
  float d = dot(vPlace, vPlace);
  oColor = vec4(vColor.rgb * (exp(-0.5 * d) + vColor.a * exp(-0.12 * d)), 0.0);
}
