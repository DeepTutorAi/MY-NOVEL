in vec2 vUv;
in vec3 vWorld;
in vec3 vFog;
in vec3 vBehind;
in vec3 vLeft;
in vec3 vRight;
in vec3 vFront;
flat in vec4 vForm;
flat in vec4 vGain;
flat in vec3 vTint;
uniform sampler2DArray uLight;
uniform sampler2DArray uHue;
uniform sampler2D uAirMap;
uniform vec2 uScreen;
uniform float uCores;
out vec4 oColor;

vec3 silver(vec3 hue) { return mix(vec3(dot(hue, vec3(0.3, 0.59, 0.11))), hue, 0.62) * vec3(0.96, 1.0, 1.03); }

void main() {
  vec3 air = texture(uAirMap, gl_FragCoord.xy * uScreen).rgb;
  if (vForm.x < 0.0) {
    vec2 q = vUv * 2.0 - 1.0;
    if (vForm.x < -1.5) {
      // Light that hangs in the air around a flame.
      float r = length(q);
      if (r >= 1.0) discard;
      oColor = vec4(vTint * vGain.w * vForm.w * (1.0 - vFog.x) * (0.105 / (r + 0.055) - 0.0995) * (1.0 - r), 0.0);
      return;
    }
    // A bank of mist.
    vec2 at = vWorld.xy * vec2(0.13, 0.42) + vec2(vWorld.z * 0.37 + uEye.w * 0.006, 0.0);
    float n = texture(uNoise, at).r * 0.65 + texture(uNoise, at * 2.3 + 0.4).r * 0.35;
    float body = (1.0 - q.x * q.x) * smoothstep(-1.0, -0.55, q.y) * smoothstep(1.0, -0.2, q.y);
    // It lies on the soil and does not end in a line where the soil rises.
    // A haze that carries light far is more even.
    float wide = vForm.z;
    float a = vGain.w * vGain.y * vForm.w * mix(smoothstep(0.30, 0.72, n), 0.75 + 0.5 * n, 0.8 * wide) * body * smoothstep(-0.06 * wide, mix(0.5, 0.34, wide), vFog.y);
    if (a < 0.004) discard;
    vec3 c = air * mix(1.7, 0.8, wide) + uMoon.rgb * 0.010 * vFog.z + (vBehind + vLeft + vRight + vFront) * 0.035;
    // Near a flame the mist is a screen: the wings of a moth stand on it larger than a person.
    for (int i = 0; i < int(uCount.y); i++) {
      vec3 d = uLamp[i].xyz - vWorld;
      float d2 = dot(d, d);
      // Amber over blue air would turn to mauve: the haze itself is a little green.
      // On the haze only the wings stand, not the bars of the lantern as well.
      c += uGlow[i].rgb * vec3(0.92, 1.18, 1.0) * mix(reach(i, vWorld), 1.0, wide) * mix(0.085 / (d2 + 0.55), 0.060 / (1.0 + 0.12 * d2), wide);
    }
    oColor = vec4(c * eclipse(vWorld) * a, a);
    return;
  }

  vec3 place = vec3(vUv, vForm.x);
  vec4 l = texture(uLight, place, vForm.y);
  float a = l.a * vForm.w;
  if (uCores > 0.5) {
    if (a < 0.9) discard;
  } else if (a < 0.006) {
    discard;
  }
  vec4 h = texture(uHue, place, vForm.y);
  bool own = vForm.z > 0.0;
  vec3 hue = h.rgb * 3.0 * (own ? vec3(1.0) : vTint);
  vec4 s = vec4(l.rgb * l.rgb, h.a * h.a) * vGain.x;
  float glow = l.g * l.g;
  if (own) s = vec4(s.r, s.b, s.b, s.b);

  vec3 c = s.r * uMoon.rgb * vGain.y * vFog.z * silver(hue);
  c += (s.g + s.b + s.a) * 0.75 * mix(silver(hue), hue, 0.5) * uSky.rgb;
  vec3 warm = s.r * vBehind + s.g * vLeft + s.b * vRight + s.a * vFront;
  for (int i = 0; i < int(uCount.y); i++) {
    vec3 d = uLamp[i].xyz - vWorld;
    float d2 = dot(d, d) + 0.05;
    if (d2 > 70.0) continue;
    vec3 n = d * inversesqrt(d2);
    vec4 w = max(vec4(dot(n, vec3(-0.18, 0.52, -0.84)), dot(n, vec3(-0.85, 0.10, 0.53)), dot(n, vec3(0.85, 0.10, 0.53)), dot(n, vec3(0.0, 0.22, 0.98))), 0.0);
    w *= w;
    w /= dot(w, vec4(1.0)) + 0.12;
    warm += uGlow[i].rgb / (d2 + 0.10) * reach(i, vWorld) * dot(w * vec4(0.75, 1.0, 1.0, 1.0), s);
  }
  c += warm * vGain.z * hue * vec3(1.02, 1.0, 0.86);
  if (own) c += glow * (0.45 + 1.1 * glow) * vForm.z * vGain.w * h.rgb * 3.0 * vTint;
  else a *= vGain.w;
  c *= mix(0.42, 1.0, smoothstep(0.0, 0.28, vFog.y));
  oColor = vec4(mix(c, air, vFog.x) * eclipse(vWorld) * a, a);
}
