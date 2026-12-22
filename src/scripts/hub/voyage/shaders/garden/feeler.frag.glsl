in vec3 vWorld;
in vec2 vUv;
flat in float vAlpha;
uniform sampler2D uWingPaint;
out vec4 oColor;
void main() {
  float a = texture(uWingPaint, vUv, -0.4).a * vAlpha;
  if (a < 0.02) discard;
  vec3 v = normalize(uEye.xyz - vWorld);
  oColor = vec4(mix(sheer(vWorld, v, vec3(0.50, 0.47, 0.36), 0.9, 1.0), airColour(-v), veil(vWorld)) * a, a);
}
