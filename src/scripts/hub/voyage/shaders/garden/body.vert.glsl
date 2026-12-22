// Head, thorax and abdomen in shells of fur, one instance per shell.
layout(location = 0) in vec2 aAt;
uniform int uFirst;
uniform int uShells;
out vec3 vWorld;
out vec3 vNormal;
out vec2 vUv;
flat out vec2 vKind;    // alpha, shell

float girth(float y) {
  float a = 0.33 * sqrt(max(0.0, 1.0 - pow((y + 0.95) / 1.30, 2.0)));
  float t = 0.44 * sqrt(max(0.0, 1.0 - pow((y - 0.38) / 0.72, 2.0)));
  float h = 0.23 * sqrt(max(0.0, 1.0 - pow((y - 1.18) / 0.27, 2.0)));
  return max(max(a, t), h);
}
vec3 at(int i, vec2 q, float shell) {
  float y = mix(-2.24, 1.44, q.y);
  float r = girth(y);
  float th = q.x * 2.0 * PI;
  float fur = shell * (0.26 * smoothstep(1.35, 0.4, y) * smoothstep(-1.0, 0.1, y) + 0.12) * step(0.01, r);
  return seat(i, vec3(cos(th) * (r + fur), y - shell * shell * 0.34, sin(th) * (r * 0.92 + fur) - 0.10));
}
void main() {
  int i = uFirst + gl_InstanceID / uShells;
  float shell = float(gl_InstanceID % uShells) / float(uShells - 1);
  vec3 p = at(i, aAt, shell);
  vec3 n = normalize(cross(at(i, aAt + vec2(0.01, 0.0), shell) - p, at(i, aAt + vec2(0.0, 0.02), shell) - p));
  vNormal = dot(n, p - uAt[i].xyz) < 0.0 ? -n : n;
  vWorld = p;
  vUv = aAt;
  vKind = vec2(uWing[i].w, shell);
  gl_Position = project(p);
}
