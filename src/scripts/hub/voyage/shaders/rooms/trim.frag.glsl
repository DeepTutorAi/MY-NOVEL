// What frames the painted walls: a beam with gilt caps, pierced panels over lit paper, and the coffered ceiling.
in vec3 vAt;
in vec2 vWall;
in float vPane;
flat in int vPart;       // 0 to 2: over the walls, 3: the ceiling
out vec4 oColor;
uniform int uSeason;

/** Distance from the lines of a lattice of hexagons. */
float hexagons(vec2 p) {
  const vec2 r = vec2(1.0, 1.7320508);
  p.y *= 1.1547;
  vec2 a = mod(p, r) - r * 0.5, b = mod(p - r * 0.5, r) - r * 0.5;
  vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
  return 0.5 - max(dot(g, r * 0.5), g.x);
}

vec3 over(vec3 air) {
  float x = vWall.x, y = vWall.y, px = fwidth(y) + fwidth(x);
  vec3 lacquer = vec3(0.013, 0.009, 0.008) + air * 0.07 * exp(-pow((y - 0.085) / 0.012, 2.0));
  float post = abs(mod(x, PANEL) - 0.65);
  if (y < 0.13) {
    vec2 to = vec2(abs(mod(x + 0.65, PANEL) - 0.65), (y - 0.065) * 1.1);
    float r = length(to);
    vec3 cap = GOLD * vec3(0.9, 0.72, 0.5) * air * (0.16 + 3.4 * max(y - 0.04, 0.0)) * (1.0 - 0.55 * smoothstep(0.012, 0.0, abs(r - 0.030 - 0.006 * cos(6.0 * atan(to.y, to.x))) - 0.002));
    return mix(lacquer, cap, smoothstep(0.055, 0.055 - max(0.004, px), r));
  }
  float k = hexagons(vec2(x, y) * 9.0), soft = max(0.015, px * 9.0);
  vec3 paper = air * vec3(0.80, 0.62, 0.42) * (0.75 + 0.5 * vn(vec2(x, y) * 5.0)) * mix(0.55, 1.15, smoothstep(0.13, 0.55, y));
  vec3 wood = GOLD * air * (0.30 + 0.5 * smoothstep(0.055, 0.03, k));
  vec3 c = mix(paper, wood, smoothstep(0.0675 + soft * 0.5, 0.0675 - soft * 0.5, k));
  float inner = min(min(y - 0.13, 0.60 - y), 0.615 - post);
  return mix(lacquer * 1.4, c * mix(0.75, 1.0, smoothstep(0.0, 0.12, inner)), smoothstep(0.013 - max(0.003, px * 0.5), 0.013 + max(0.003, px * 0.5), inner));
}

vec3 ceiling(vec3 air) {
  vec2 q = vAt.xz / 0.65, id = floor(q), f = fract(q) - 0.5;
  float e = max(abs(f.x), abs(f.y)), px = length(fwidth(q));
  vec3 lacquer = vec3(0.012, 0.009, 0.008) + air * 0.035 * smoothstep(0.44, 0.43, e);
  float r = length(f), turn = atan(f.y, f.x), soft = max(0.02, px);
  float rose = smoothstep(soft, 0.0, abs(r - 0.27 - 0.035 * cos(8.0 * turn + h1(id) * 6.0)) - 0.012) + smoothstep(soft, 0.0, abs(r - 0.13 - 0.03 * cos(5.0 * turn)) - 0.010);
  vec3 g = mix(leafTone(uSeason) * air * 0.17 * (0.8 + 0.4 * h1(id)), vec3(0.10, 0.035, 0.03) * air, clamp(rose, 0.0, 1.0) * 0.8);
  return mix(g, lacquer, smoothstep(0.415 - max(0.005, px), 0.415 + max(0.005, px), e));
}

void main() {
  vec3 air = airTone(uSeason);
  oColor = vec4((vPart == 3 ? ceiling(air) : over(air)) + haze(vAt), distance(vAt, uEye));
}
