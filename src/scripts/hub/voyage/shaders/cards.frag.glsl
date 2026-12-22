in vec3 vAt;
in vec2 vUv;
in vec3 vWarm;
in vec3 vTint;
flat in vec4 vLook;
flat in vec3 vKind;
out vec4 oColor;
uniform sampler2DArray uPlates;
uniform sampler2D uNoise;
uniform sampler2D uGlow;
uniform sampler2D uAir;       // colour of deep mist per screen position
uniform vec2 uScreen;         // one over the size of the target
uniform float uGlowRows;
uniform float uCores;         // 1 in the front-to-back pass that keeps only solid texels

const float FAR_BANK = 7.0; // its place in PLATES (canal-core.ts)
const float LILY = 12.0;
const float BLOOM = 13.0;
const float SOLID = 0.94;
const vec3 FIREFLY = vec3(0.50, 0.86, 0.17);

vec4 plate(vec2 uv, float layer, float blur) {
  uv.y = 1.0 - uv.y;
  if (blur < 0.05) return texture(uPlates, vec3(uv, layer));
  vec2 r = exp2(blur) * vec2(0.9) / vec2(textureSize(uPlates, 0).xy);
  vec4 c = textureLod(uPlates, vec3(uv, layer), blur) * 0.28;
  c += textureLod(uPlates, vec3(uv + r, layer), blur) * 0.18;
  c += textureLod(uPlates, vec3(uv - r, layer), blur) * 0.18;
  c += textureLod(uPlates, vec3(uv + vec2(r.x, -r.y), layer), blur) * 0.18;
  c += textureLod(uPlates, vec3(uv + vec2(-r.x, r.y), layer), blur) * 0.18;
  return c;
}

void main() {
  int kind = int(vKind.x);
  if (kind == 1) {
    vec2 q = vUv * 2.0 - 1.0;
    float r2 = dot(q, q);
    if (r2 > 1.0) discard;
    float px = vKind.z;
    float core = exp(-r2 * px * px / 1.7);
    float halo = (1.0 - r2) * (1.0 - r2) / (1.0 + 26.0 * r2);
    oColor = vec4(vTint * (core * 9.5 + halo * 0.75), 0.0);
    return;
  }
  if (kind == 2) {
    float r = length(vUv * 2.0 - 1.0);
    float fall = max(1.0 - r, 0.0);
    oColor = vec4(vTint * fall * fall * (0.06 + 0.62 * exp(-r * 8.0)), 0.0);
    return;
  }
  if (vAt.y < -0.02) discard;
  vec3 deep = texture(uAir, gl_FragCoord.xy * uScreen).rgb;
  if (kind == 3) {
    float near = smoothstep(4.0, 13.0, uEye.z - vAt.z);
    vec2 flow = vec2(vAt.x * 0.030 + vLook.x * 7.0 + uTime * 0.0052, vAt.y * 0.085 + vLook.x * 3.0);
    float n = texture(uNoise, flow).r * 0.62 + texture(uNoise, flow * vec2(2.3, 1.7) - vec2(uTime * 0.0065, 0.0)).g * 0.38;
    float bed = smoothstep(0.0, 0.10, vUv.y) * pow(1.0 - vUv.y, 1.7);
    float side = smoothstep(0.0, 0.2, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
    float a = smoothstep(0.36, 0.72, n) * bed * side * near * uMist.w;
    float clear = clearness(vAt);
    vec3 to = vAt - uLanternAt;
    vec3 c = deep * 1.55 + vWarm + uLantern * 0.030 / (2.0 + dot(to, to)) + FIREFLY * uSwarm * 0.020 + uAccent * 0.045;
    oColor = vec4(mix(deep, c, clear) * a, a);
    return;
  }

  vec4 t = plate(vUv, vKind.y, vKind.z);
  vec2 rim = min(vUv, 1.0 - vUv);
  float a = t.a * smoothstep(-0.02, 0.05, vAt.y) * vTint.x * smoothstep(0.0, 0.012 + 0.03 * vKind.z, rim.x);
  if (vLook.w > 0.0) a *= smoothstep(0.0, 0.05, vUv.y);
  if (uCores > 0.5 ? a < SOLID : a < 0.004) discard;
  vec3 light = t.rgb * t.rgb;
  // The far shore is mist that happens to have a shape.
  float clear = clearness(vAt) * (vKind.y == FAR_BANK ? 0.42 : 1.0);
  vec3 to = vAt - uLanternAt;
  // Lamplight stays local: beyond a few metres the trees belong to the moon and the fireflies.
  float reach = dot(to, to);
  vec3 warm = uLantern / (1.4 + reach * (1.0 + 0.07 * reach)) + vWarm;
  // Moonlight that reaches the crowns is thinned near the water by the bank behind.
  // Leaves return moonlight a little greener and lamplight as olive; wood keeps its colour.
  bool leaf = vLook.z > -1.5;
  float rimlight = leaf ? light.r * mix(0.20, 1.30, smoothstep(0.05, 0.55, light.r)) : light.r;
  vec3 c = uMoon * (leaf ? vec3(0.30, 0.47, 0.49) : vec3(0.85)) * vLook.y * rimlight * mix(0.55, 1.0, smoothstep(0.3, 5.0, vAt.y));
  // Overhanging twigs are close to the lamp but face away from it.
  c += warm * (leaf ? vec3(0.42, 0.62, 0.30) : vec3(0.8)) * light.g * (vLook.w > 0.0 ? 0.03 : 1.0);
  if (vLook.z < -1.5) {
    float flicker = 0.94 + 0.06 * sin(uTime * 2.1 + vLook.x * 30.0) * sin(uTime * 3.7);
    c += lamplight(int(-vLook.z) - 2) * light.b * 3.4 * flicker;
  } else if (vLook.z > -0.5) {
    vec2 cell = vec2(clamp(vUv.x, 0.125, 0.875), (vLook.z * 2.0 + clamp(vUv.y * 2.0, 0.5, 1.5)) / (uGlowRows * 2.0));
    float swarm = texture(uGlow, cell).r;
    // The glow bends over before it hides the leaves, and close crowns take less of it.
    float near = mix(0.34, 1.0, smoothstep(5.0, 20.0, uEye.z - vAt.z));
    float glow = swarm * near * (light.b * 2.9 + light.g * 0.22);
    c += FIREFLY * (glow / (1.0 + 1.9 * glow)) * (0.55 + 0.9 * light.g + 0.6 * light.r);
  }
  if (vKind.y == BLOOM) {
    // White petals with a breath of violet; the heart is gold, and wakes when the water near it is touched.
    float heart = vTint.y * (0.95 + 3.0 * vTint.z);
    c = uMoon * mix(vec3(0.34, 0.44, 0.38), vec3(0.86, 0.80, 1.0), 0.35 + 0.65 * vTint.y) * (0.95 * light.r + 0.05);
    c += warm * vec3(0.9, 0.78, 0.72) * light.g * 0.55;
    c += vec3(1.0, 0.60, 0.20) * light.b * heart + vec3(0.9, 0.55, 0.62) * light.b * (1.0 - light.b) * heart * 0.5;
    c += vec3(0.95, 0.58, 0.30) * light.g * vTint.z * 0.16;
  } else if (vKind.y == LILY) {
    // Wet leaves lie open to the moon.
    c = c * 2.5 + FIREFLY * vTint.z * 0.12 * light.r;
  }
  // What the mist itself puts on a surface keeps the shaded side from going black.
  c += deep * (0.06 + 0.22 * light.g + 0.25 * light.r);
  // Twigs over the eye are lit by nothing but the open sky.
  if (vLook.w > 0.0) c += uMoon * vec3(0.008, 0.015, 0.021);
  oColor = vec4(mix(deep, c, clear) * a, a);
}
