#version 300 es
// The painted rooms: what every surface shares. Sizes in metres, as in rooms-core.ts. Colours are linear light.
precision highp float;
precision highp int;

const float HALF = 2.6;
const float DOOR = 2.4;
const float DEPTH = 5.2;
const float PANEL = 1.3;
const float FIRST_Z = 3.2;
const vec3 GOLD = vec3(1.0, 0.77, 0.38);

uniform vec3 uEye;
uniform float uTime;
uniform vec4 uLamps[4];  // places of the paper lamps in sight, and how brightly each burns

float h1(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.7)); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.0), f.x), f.y);
}

// The light of each season: gold morning, bright noon, late amber, moonlit silver.
vec3 leafTone(int s) { return s == 3 ? vec3(0.86, 0.88, 0.90) : s == 1 ? vec3(1.0, 0.78, 0.40) : s == 2 ? vec3(1.0, 0.70, 0.30) : GOLD; }
vec3 airTone(int s) { return s == 3 ? vec3(0.570, 0.681, 0.883) : s == 1 ? vec3(1.020, 0.949, 0.796) : s == 2 ? vec3(0.800, 0.656, 0.480) : vec3(0.980, 0.882, 0.745); }

/** Light of the paper lamps in the air between the eye and a place. */
vec3 haze(vec3 at) {
  vec3 way = at - uEye;
  float reach = length(way), sum = 0.0;
  way /= reach;
  for (int i = 0; i < 4; i++) {
    vec3 to = uLamps[i].xyz - uEye;
    float along = dot(to, way);
    vec3 past = (way * along - to) * vec3(1.0, 0.62, 1.0);
    sum += uLamps[i].w * smoothstep(reach + 0.45, reach + 0.15, along) * 0.0085 / (dot(past, past) + 0.035);
  }
  return vec3(1.0, 0.56, 0.24) * sum;
}
