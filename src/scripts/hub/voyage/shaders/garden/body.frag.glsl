in vec3 vWorld;
in vec3 vNormal;
in vec2 vUv;
flat in vec2 vKind;
out vec4 oColor;
void main() {
  float f = texture(uNoise, vUv * vec2(4.0, 1.6)).b * 0.85 + texture(uNoise, vUv * vec2(9.0, 2.2) + 0.3).b * 0.35;
  float shell = vKind.y;
  float a = shell < 0.01 ? 1.0 : smoothstep(shell * 0.92, shell * 0.92 + 0.12, f) * (1.0 - shell * 0.55);
  if (a < 0.03) discard;
  float y = vUv.y;
  vec3 skin = mix(vec3(0.80, 0.78, 0.70), vec3(0.86, 0.88, 0.80), smoothstep(0.5, 0.75, y));
  skin = mix(skin, vec3(0.30, 0.12, 0.17), smoothstep(0.868, 0.885, y) * smoothstep(0.93, 0.90, y) * 0.8);
  skin *= 0.40 + 0.75 * shell + 0.10 * sin(y * 58.0) * smoothstep(0.6, 0.5, y);
  a *= vKind.x;
  oColor = vec4(mix(sheer(vWorld, vNormal, skin, 0.45, 1.0), airColour(normalize(vWorld - uEye.xyz)), veil(vWorld)) * a, a);
}
