uniform sampler2D uWings;

/** How deep p lies in the shadow of the wings that are in a lantern's light. */
float wingShadow(vec3 p) {
  if (uCast.w < 0.0) return 0.0;
  vec4 lamp = uLamp[int(uCast.w)];
  vec3 d = p - lamp.xyz;
  float t = (uCast.z - lamp.z) / (abs(d.z) < 1e-3 ? 1e-3 : d.z);
  if (t <= 0.0 || t >= 0.95) return 0.0;
  vec2 q = lamp.xy + d.xy * t - uCast.xy;
  vec2 c = vec2(dot(q, uCastTo.xy), dot(q, uCastTo.zw)) + 0.5;
  vec2 inside = step(vec2(0.0), c) * step(c, vec2(1.0));
  return inside.x * inside.y * textureLod(uWings, c, 2.6 + 1.2 * (1.0 - t)).r;
}

/** What reaches p from lantern i: past the bars and the roof of its cage, and past wings in its light. */
float reach(int i, vec3 p) {
  vec3 d = p - uLamp[i].xyz;
  float far = length(d);
  float k = 1.0;
  if (uGlow[i].w > -9.0) {
    float a = fract((atan(d.z, d.x) + uGlow[i].w) * 3.0 / PI) - 0.5;
    float width = mix(0.095, 0.021, smoothstep(0.2, 2.0, far));
    k = 1.0 - 0.6 * smoothstep(width * 2.4, width * 0.6, abs(a) * PI / 3.0);
    float up = d.y / far;
    k *= smoothstep(0.80, 0.34, up) * mix(0.30, 1.0, smoothstep(-0.97, -0.80, up));
  }
  return int(uCast.w) == i ? k * (1.0 - 0.9 * wingShadow(p)) : k;
}

/**
 * Wings right behind a flame darken the garden itself, not only what the flame lights. Hedge, trees and haze lie at
 * many depths; seen from the path they all show one shape, as if it stood on a wall just behind the lantern.
 */
const float WALL = 1.2;                // HAZE_M in garden-core.ts
float eclipse(vec3 p) {
  if (uCount.w <= 0.0 || uCast.w < 0.0) return 1.0;
  float wall = uLamp[int(uCast.w)].z - WALL;
  if (p.z > wall + 0.9) return 1.0;
  return 1.0 - 0.72 * uCount.w * wingShadow(uEye.xyz + (p - uEye.xyz) * (wall - uEye.z) / (p.z - uEye.z));
}

float glint(vec3 n, vec3 v, vec3 l, float rough) {
  vec3 h = normalize(v + l);
  float a = rough * rough;
  float a2 = a * a;
  float nh = max(dot(n, h), 0.0);
  float nv = max(dot(n, v), 0.02);
  float nl = max(dot(n, l), 0.0);
  float d = nh * nh * (a2 - 1.0) + 1.0;
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float g = 1.0 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k));
  float f = 0.04 + 0.96 * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  return min(a2 / (PI * d * d) * g * f * 0.25, 5.0) * nl;
}

/** Stone, soil, water: something the light does not pass through. */
vec3 solid(vec3 p, vec3 n, vec3 skin, float rough, float shade, float nook) {
  vec3 v = normalize(uEye.xyz - p);
  vec3 c = skin * (uMoon.rgb * 0.32 * max(dot(n, normalize(uMoonD.xyz + vec3(0.0, 0.22, 0.0))), 0.0) * shade + uSky.rgb * 1.6 * (0.6 + 0.4 * n.y) * nook);
  c += uMoon.rgb * glint(n, v, uMoonD.xyz, rough) * shade * nook;
  float rim = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  c += airColour(reflect(-v, n)) * rim * (1.0 - rough) * 1.4 * nook;
  int count = min(int(uCount.x), 4);
  for (int i = 0; i < count; i++) {
    vec3 l = uLamp[i].xyz - p;
    float d2 = dot(l, l);
    if (d2 > 90.0) continue;
    l *= inversesqrt(d2);
    c += uGlow[i].rgb / (d2 + 0.06) * reach(i, p) * nook * (skin * max(dot(n, l) * 0.9 + 0.1, 0.0) + 0.55 * glint(n, v, l, max(rough, 0.28)));
  }
  return c * eclipse(p);
}

/** Lanterns on a petal or a wing, which take light on both faces. */
vec3 lamplight(vec3 p, vec3 n, vec3 skin, vec3 pass) {
  vec3 warm = vec3(0.0);
  for (int i = 0; i < int(uCount.x); i++) {
    vec3 l = uLamp[i].xyz - p;
    float d2 = dot(l, l);
    if (d2 > 60.0) continue;
    l *= inversesqrt(d2);
    float k = dot(n, l);
    warm += uGlow[i].rgb / (d2 + 0.05) * (skin * max(k * 0.85 + 0.15, 0.0) + pass * max(-k * 0.85 + 0.15, 0.0));
  }
  // Right at a flame they would burn out; the eye keeps their pattern.
  return warm / (1.0 + 2.3 * max(warm.r, warm.g));
}

vec3 sheer(vec3 p, vec3 n, vec3 skin, float through, float shade) {
  vec3 v = normalize(uEye.xyz - p);
  n = normalize(n);
  if (dot(n, v) < 0.0) n = -n;
  vec3 pass = skin * sqrt(max(skin, 0.0)) * 1.25 * through;
  float m = dot(n, normalize(uMoonD.xyz + vec3(0.0, 0.35, 0.0)));
  vec3 c = (skin * max(m, 0.0) + pass * max(-m, 0.0)) * uMoon.rgb * 0.27 * shade + skin * uSky.rgb * 1.6;
  return (c + lamplight(p, n, skin, pass)) * eclipse(p);
}
