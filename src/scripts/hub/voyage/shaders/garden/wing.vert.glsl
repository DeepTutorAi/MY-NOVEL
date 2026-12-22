// One of a luna moth's four wings: a bent sheet; the hind ones trail long tails. Drawn 4 times per moth.
layout(location = 0) in vec2 aAt;
uniform int uFirst;
out vec3 vWorld;
out vec3 vNormal;
out vec2 vUv;
flat out vec2 vKind;    // alpha, hind

vec3 at(int i, vec2 q, float side, bool hind) {
  vec4 w = uWing[i];
  vec2 p = hind ? vec2(-0.12 + q.x * 3.863, 0.42 - q.y * 8.6) : vec2(-0.12 + q.x * 5.70, 2.42 - q.y * 3.34);
  float sweep = w.y * (hind ? -0.35 : 1.0);
  p = mat2(cos(sweep), sin(sweep), -sin(sweep), cos(sweep)) * p;
  if (hind) p.y -= 0.25;
  float s = max(p.x, 0.0);
  float turn = (hind ? uBack[i].w : uFacing[i].w) + w.x * pow(s / 5.4, 1.4) * (1.0 + 0.35 * smoothstep(1.0, -1.5, p.y));
  float camber = 0.10 * sin(clamp(s / 5.0, 0.0, 1.0) * PI) * (1.0 - 0.5 * abs(p.y));
  vec3 r = vec3(s * cos(turn) + min(p.x, 0.0), p.y, s * sin(turn) + camber);
  if (hind) {
    float t = max(-p.y - 2.2, 0.0);
    r.z += 0.030 * t * t * sin(w.z + t * 0.55) - 0.02 * t * t * w.x;
    r.x += 0.07 * t * sin(w.z * 0.7 + t * 0.8);
  }
  r.z += 0.035 * sin(p.x * 2.1 + p.y * 1.7 + w.z);
  r.x = (r.x + 0.28) * side;
  return seat(i, r);
}

void main() {
  int i = uFirst + gl_InstanceID / 4;
  int k = gl_InstanceID % 4;
  bool hind = k < 2;
  float side = k % 2 == 0 ? -1.0 : 1.0;
  vec3 p = at(i, aAt, side, hind);
  vNormal = cross(at(i, aAt + vec2(0.01, 0.0), side, hind) - p, at(i, aAt - vec2(0.0, 0.01), side, hind) - p) * side;
  vNormal = normalize(vNormal);
  vWorld = p;
  // The picture holds both: the fore wing left, the hind wing with its tail right.
  vUv = hind ? vec2(0.6901 + aAt.x * 0.3099, aAt.y) : vec2(aAt.x * 0.6901, aAt.y * 0.5859);
  vKind = vec2(uWing[i].w, hind ? 1.0 : 0.0);
  gl_Position = project(p);
}
