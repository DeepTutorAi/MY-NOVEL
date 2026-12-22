in vec3 vWorld;
in vec3 vNormal;
in vec2 vUv;
flat in vec2 vKind;
uniform sampler2D uWingPaint;   // colour and coverage
uniform sampler2D uWingVein;    // what a wing keeps back when light stands behind it
out vec4 oColor;

void main() {
  vec4 t = texture(uWingPaint, vUv, -0.4);
  if (t.a < 0.02) discard;
  vec3 skin = pow(t.rgb, vec3(2.2));
  skin = mix(vec3(dot(skin, vec3(0.3, 0.59, 0.11))), skin, 0.84);
  float vein = texture(uWingVein, vUv, -0.4).r;
  vec3 n = normalize(vNormal);
  vec3 v = normalize(uEye.xyz - vWorld);
  vec3 gx = dFdx(vWorld);
  vec3 gy = dFdy(vWorld);
  vec3 r1 = cross(gy, n);
  vec3 r2 = cross(n, gx);
  float area = dot(gx, r1);
  float h = (1.0 - vein) * 0.0011 * clamp(1.6 - length(gx) * 700.0, 0.0, 1.0);
  n = normalize(abs(area) * n - sign(area) * (dFdx(h) * r1 + dFdy(h) * r2) * 1.1);
  if (dot(n, v) < 0.0) n = -n;
  float through = mix(0.16, 1.15, vein * vein);
  vec3 c = lamplight(vWorld, n, skin, skin * sqrt(max(skin, 0.0)) * 1.25 * through);
  // Under the moon a luna moth is pale jade: the light stands in the wing that faces it and shows its veins and rim.
  vec3 jade = mix(vec3(dot(skin, vec3(0.3, 0.59, 0.11))), skin, 0.80) * vec3(1.20, 1.0, 0.72);
  float facing = dot(n, normalize(uMoonD.xyz + vec3(0.0, 0.35, 0.0)));
  float rim = smoothstep(0.96, 0.55, textureLod(uWingPaint, vUv, 3.2).a);
  c += uMoon.rgb * jade * (0.24 * max(facing, 0.0) + 0.46 * max(-facing, 0.0) * mix(0.10, 1.0, vein * vein) + 0.05 * (1.0 - vein) + 0.10 * rim) + jade * uSky.rgb * 1.5;
  c += skin * skin * vein * uMoon.rgb * 0.06 * pow(max(dot(-v, uMoonD.xyz), 0.0), 160.0);
  c += uMoon.rgb * 0.045 * pow(1.0 - abs(dot(n, v)), 2.5) * mix(skin, vec3(0.7, 0.9, 0.8), 0.4);
  float a = t.a * vKind.x;
  oColor = vec4(mix(c, airColour(-v), veil(vWorld)) * a, a);
}
