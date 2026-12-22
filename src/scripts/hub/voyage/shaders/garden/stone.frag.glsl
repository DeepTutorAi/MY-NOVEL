in vec3 vWorld;
in vec3 vNormal;
in float vRing;
flat in float vSeed;
uniform sampler2D uAirMap;
uniform vec2 uScreen;
out vec4 oColor;

float relief(vec2 q) { return texture(uNoise, q * 1.15).r * 0.060 + texture(uNoise, q * 0.9).g * 0.018 + texture(uNoise, q * 3.3).g * 0.0032; }

void main() {
  vec3 p = vWorld;
  // Down the sides the pattern runs with the height, or it would be drawn into streaks.
  vec2 q = p.xz + vSeed * 3.7 + vec2(0.6, 1.0) * p.y * smoothstep(4.0, 5.4, vRing);
  float far = length(p - uEye.xyz);
  vec4 a = texture(uNoise, q * 0.5);
  vec4 b = texture(uNoise, q * 1.7);
  vec4 c = texture(uNoise, q * 6.1);
  float e = 0.010 + far * 0.0045;
  float h = relief(q);
  vec2 g = vec2(relief(q + vec2(e, 0.0)) - h, relief(q + vec2(0.0, e)) - h) / e;
  vec3 n = normalize(normalize(vNormal) - vec3(g.x, 0.0, g.y) * mix(0.72, 0.36, smoothstep(3.0, 16.0, far)));
  float edge = smoothstep(2.6, 4.6, vRing);
  float wet = clamp(smoothstep(0.40, 0.62, a.r * 0.7 + b.r * 0.4) + 0.6 * uSky.w, 0.0, 1.0);
  vec3 skin = vec3(0.150, 0.150, 0.158) * (0.45 + b.g) * (0.75 + 0.5 * c.g) * (0.75 + 0.5 * fract(vSeed * 9.1));
  skin = mix(skin, vec3(0.052, 0.075, 0.022) * (0.4 + 1.3 * c.g), smoothstep(0.50, 0.72, a.g * 0.55 + b.r * 0.3 + edge * 0.36));
  skin *= mix(1.0, 0.62, wet);
  float rough = min(mix(0.62, 0.30, wet) + edge * 0.18 + far * 0.012, 0.8);
  float nook = mix(1.0, 0.30, smoothstep(4.6, 6.4, vRing) * (1.0 - step(6.99, vRing)));
  oColor = vec4(mix(solid(p, n, skin, rough, bars(p) * open(p), nook), texture(uAirMap, gl_FragCoord.xy * uScreen).rgb, veil(p)), 0.0);
}
