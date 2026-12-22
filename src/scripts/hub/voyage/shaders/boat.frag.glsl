in vec3 vAt;
in vec2 vUv;
out vec4 oColor;
uniform sampler2DArray uPlates;
uniform float uLayer;

void main() {
  vec4 t = texture(uPlates, vec3(vUv.x, 1.0 - vUv.y, uLayer));
  vec3 light = t.rgb * t.rgb;
  vec3 dir = normalize(vAt - uEye);
  // The lamp hangs at the prow: the light runs out along the planks towards the reader.
  float reach = mix(0.07, 1.0, pow(clamp(vUv.y / 0.8, 0.0, 1.0), 2.6));
  vec3 c = uMoon * light.r * 0.20 + uLantern * uFlicker * light.g * 0.12 * reach;
  // Blue is what the sky puts into the hull.
  c += (uMoon * 0.018 + air(dir) * 0.45) * light.b;
  c += air(dir) * 0.05 + vec3(0.50, 0.86, 0.17) * uSwarm * 0.006;
  oColor = vec4(c * t.a, t.a);
}
