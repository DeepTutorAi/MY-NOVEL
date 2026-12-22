// Flagstones and the stones of the bridge walls: one row of uShape each (garden-core.ts, layStones).
layout(location = 0) in vec2 aAt;
uniform highp sampler2D uShape;
uniform int uFirst;
out vec3 vWorld;
out vec3 vNormal;
flat out float vSeed;
out float vRing;
const float P[8] = float[8](0.0, 0.45, 0.80, 0.915, 0.965, 0.992, 1.0, 1.0);
const float Y[8] = float[8](0.070, 0.070, 0.069, 0.065, 0.053, 0.032, 0.0, -0.06);

vec4 cell(int i) { return texelFetch(uShape, ivec2(i, uFirst + gl_InstanceID), 0); }

vec3 at(float turn, float v, vec4 c, vec4 more) {
  float k = fract(turn) * 32.0;
  int i = int(floor(k));
  vec4 a = cell(2 + i / 4);
  int j = (i + 1) % 32;
  vec4 b = cell(2 + j / 4);
  float r = mix(a[i % 4], b[j % 4], fract(k));
  int s = min(int(floor(v)), 6);
  float f = v - float(s);
  float t = mix(P[s], P[s + 1], f);
  float y = mix(Y[s], Y[s + 1], f) * (0.75 + 0.5 * fract(c.z * 7.3)) * (1.0 + more.z);
  float th = turn * 2.0 * PI;
  vec2 d = vec2(cos(th), sin(th)) * r * t;
  vec2 w = c.xy + d;
  float n = textureLod(uNoise, w * 0.40, 3.0).r - 0.5;
  return vec3(w.x, more.y + y + n * 0.05 * step(v, 4.5) + dot(d, vec2(cos(c.z * 40.0), sin(c.z * 40.0))) * more.x, w.y);
}

void main() {
  vec4 c = cell(0);
  vec4 more = cell(1);
  float v = aAt.y * 7.0;
  vec3 p = at(aAt.x, v, c, more);
  vec3 q = at(aAt.x + 0.012, v, c, more);
  vec3 s = at(aAt.x, min(v + 0.14, 6.98), c, more);
  vec3 r = at(aAt.x, max(v - 0.14, 0.0), c, more);
  vec3 n = v < 0.3 ? vec3(0.0, 1.0, 0.0) : normalize(cross(q - p, s - r));
  vNormal = n.y < 0.0 ? -n : n;
  vWorld = p;
  vRing = v;
  vSeed = c.w;
  gl_Position = project(p);
}
