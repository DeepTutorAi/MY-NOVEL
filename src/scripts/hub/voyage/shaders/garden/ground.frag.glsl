in vec3 vWorld;
uniform sampler2D uAirMap;
uniform vec2 uScreen;
uniform vec4 uDark[24];   // where plants stand: x, z, reach, strength
uniform int uDarks;
out vec4 oColor;

float relief(vec2 q) { return texture(uNoise, q * 0.42).g * 0.055 + texture(uNoise, q * 1.7).b * 0.020 + texture(uNoise, q * 4.3).g * 0.010; }

void main() {
  vec3 p = vWorld;
  float u = p.x - path(p.z);
  float far = length(p - uEye.xyz);
  vec4 a = texture(uNoise, p.xz * 0.11);
  vec4 b = texture(uNoise, p.xz * 0.46);
  vec4 c = texture(uNoise, p.xz * 2.1);
  float green = smoothstep(0.70, 1.25, abs(u) + (a.r - 0.5) * 0.9 + (b.g - 0.5) * 0.6);
  float pebble = c.b * smoothstep(0.45, 0.6, b.r);
  vec3 soil = vec3(0.060, 0.049, 0.040) * (0.45 + 1.1 * b.g) * (0.7 + 0.6 * c.g) + vec3(0.05) * pebble * (1.0 - green);
  vec3 moss = vec3(0.045, 0.066, 0.020) * (0.35 + 1.3 * c.g);
  vec3 grass = vec3(0.026, 0.043, 0.018) * (0.35 + 1.4 * texture(uNoise, p.xz * vec2(3.1, 1.3)).a);
  vec3 skin = mix(mix(soil, moss, smoothstep(0.46, 0.60, a.g + (b.r - 0.5) * 0.3)), grass, green);
  float e = 0.02 + far * 0.006;
  float h = relief(p.xz);
  float wet = uSky.w;
  float pool = smoothstep(0.58 - 0.10 * wet, 0.66 - 0.10 * wet, a.b * 0.35 + b.r * 0.72) * (1.0 - green);
  float steep = mix(1.6, 0.08, pool);
  vec3 n = normalize(vec3(-(relief(p.xz + vec2(e, 0.0)) - h) / e * steep, 1.0, -(relief(p.xz + vec2(0.0, e)) - h) / e * steep));
  // Rain draws rings in the pools.
  if (uCount.z > 0.0 && pool > 0.05 && far < 14.0) {
    vec2 g = p.xz * 5.0;
    vec2 id = floor(g);
    float s = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5);
    float age = fract(uEye.w * 1.1 + s);
    vec2 d = fract(g) - 0.5;
    float r = length(d);
    n.xz += d / max(r, 0.05) * sin((r - age * 0.5) * 60.0) * exp(-pow((r - age * 0.5) * 14.0, 2.0)) * (1.0 - age) * 0.4 * uCount.z;
    n = normalize(n);
  }
  float rough = min(mix(mix(0.62, 0.85, green), 0.18, pool) - 0.14 * wet * (1.0 - green) + far * 0.012, 0.9);
  float nook = mix(1.0, 0.55, green) * (0.55 + 0.75 * b.g);
  float dark = 1.0;
  for (int i = 0; i < uDarks; i++) {
    vec2 q = (p.xz - uDark[i].xy) / vec2(uDark[i].z, uDark[i].z * 0.55);
    dark *= 1.0 - uDark[i].w * exp(-dot(q, q) * 1.6);
  }
  nook *= dark;
  vec3 light = solid(p, n, mix(skin, skin * 0.5, pool), rough, bars(p) * open(p) * nook, nook);
  // The brook: dark water that holds the sky and the lanterns.
  float bank = smoothstep(1.25, 0.95, abs(p.z - BROOK_Z)) * (1.0 - deck(p.xz));
  if (bank > 0.0) {
    vec2 w = p.xz * vec2(1.6, 3.2) + vec2(uEye.w * 0.10, 0.0);
    float k = texture(uNoise, w).g;
    vec3 m = normalize(vec3((texture(uNoise, w + vec2(0.012, 0.0)).g - k) * 2.6, 1.0, (texture(uNoise, w + vec2(0.0, 0.012)).g - k) * 2.6));
    vec3 water = solid(p, m, vec3(0.006, 0.010, 0.012), 0.12, bars(p), 1.0);
    light = mix(light, water, bank);
  }
  oColor = vec4(mix(light, texture(uAirMap, gl_FragCoord.xy * uScreen).rgb, veil(p)), 0.0);
}
