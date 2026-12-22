in vec3 vWorld;
in vec3 vNormal;
in vec2 vAt;
flat in vec3 vState;
uniform sampler2D uAirMap;
uniform vec2 uScreen;
out vec4 oColor;

void main() {
  float th = vAt.x * 2.0 * PI;
  float v = vAt.y;
  float open = vState.x;
  vec3 n = normalize(vNormal);
  float ribs = 0.5 + 0.5 * cos(5.0 * th);
  float rib = pow(ribs, 60.0) + 0.40 * pow(1.0 - ribs, 50.0) * smoothstep(1.0, 0.6, v);
  float fine = texture(uNoise, vec2(vAt.x * 3.0, v * 0.35)).a;
  vec3 skin = mix(vec3(0.80, 0.85, 0.80), vec3(0.50, 0.64, 0.40), rib * 0.62 * smoothstep(1.04, 0.55, v));
  skin *= 0.90 + 0.16 * fine;
  skin = mix(vec3(0.46, 0.60, 0.34), skin, smoothstep(0.30, 0.64, v));
  skin *= 1.0 - 0.20 * pow(1.0 - ribs, 36.0) * smoothstep(0.50, 0.74, v);
  // Shut, it is a quiet green spindle; the white comes with the light.
  skin = mix(mix(vec3(0.13, 0.20, 0.09), vec3(0.30, 0.38, 0.24), smoothstep(0.35, 0.9, v)), skin, smoothstep(0.10, 0.55, open));
  skin = mix(vec3(0.10, 0.17, 0.05), skin, smoothstep(0.16, 0.24, v));
  float nook = (gl_FrontFacing ? mix(0.26, 1.0, smoothstep(0.44, 0.74, v)) : mix(0.6, 1.0, v)) * mix(0.80, 1.0, smoothstep(0.0, 0.8, ribs));
  vec3 c = sheer(vWorld, n, skin, 0.85, vState.z) * nook;
  // Light it was given stays in the throat and shines through the petals.
  float heart = exp(-pow((v - 0.52) / 0.15, 2.0)) + 0.20 * smoothstep(0.35, 1.0, v);
  c += vec3(0.44, 0.50, 0.36) * skin * heart * vState.y * open;
  float edge = clamp((1.0 - v) / max(fwidth(v), 1e-4), 0.0, 1.0);
  oColor = vec4(mix(c, texture(uAirMap, gl_FragCoord.xy * uScreen).rgb, veil(vWorld)) * edge, edge);
}
