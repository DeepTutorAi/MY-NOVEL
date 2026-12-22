// The night beyond the glass: the painted clouds, stars that twinkle, and the day's weather.
in vec3 vUv;
in vec2 vAt;
flat in vec4 vBox;
flat in vec4 vHow;
out vec4 oColor;
uniform sampler2DArray uColour;
uniform float uStars;
uniform float uCloud;
uniform float uRain;
uniform float uSnow;
uniform float uFlash;
uniform vec4 uFall;     // a falling star: page x and y of its head on the dome, progress, length

float starLayer(vec2 p, float cell, float share, float size) {
  vec2 id = floor(p / cell);
  float h = hash(id + cell);
  if (h > share) return 0.0;
  vec2 at = (vec2(hash(id + 3.1), hash(id + 7.7)) * 0.8 + 0.1) * cell;
  vec2 d = p - id * cell - at;
  float beat = 0.72 + 0.28 * sin(uTime * (0.5 + 1.6 * h / share) + h * 90.0);
  return exp(-dot(d, d) / (size * size)) * (0.35 + 0.65 * hash(id + 11.3)) * beat;
}

void main() {
  vec4 a = texture(uColour, vUv);
  vec3 c = a.rgb * a.rgb * 2.5;
  bool dome = vHow.z < 0.5;
  float gray = dot(c, vec3(0.25, 0.4, 0.35));
  c = mix(c, vec3(0.7, 0.85, 1.15) * gray * 0.62, uCloud);
  vec2 p = vAt + vHow.w * 311.0;
  float stars = starLayer(p, 17.0, 0.42, 0.75) * 0.45 + starLayer(p + 90.0, 43.0, 0.5, 1.0) * 1.3 + starLayer(p + 170.0, 120.0, 0.55, 1.5) * 3.2;
  c += vec3(0.82, 0.90, 1.0) * stars * uStars * (dome ? 1.0 : 0.6);
  if (dome && uFall.z > 0.0) {
    vec2 d = vBox.xy + vAt - uFall.xy;
    vec2 way = normalize(vec2(-0.86, 0.51));
    float along = dot(d, -way), across = dot(d, vec2(way.y, -way.x));
    float tail = step(0.0, along) * exp(-along / (uFall.w * 0.4)) * exp(-across * across * 0.9);
    c += vec3(0.95, 0.92, 0.85) * (tail * 2.4 + 5.0 * exp(-dot(d, d) * 0.12)) * sin(3.14159 * clamp(uFall.z, 0.0, 1.0));
  }
  if (uRain > 0.0) {
    vec2 q = vec2(vAt.x + vAt.y * 0.09, vAt.y) * vec2(0.42, 0.017);
    float column = floor(q.x);
    q.y -= uTime * 9.0 * (0.8 + 0.4 * hash(vec2(column, 5.0))) - hash(vec2(column, 3.0)) * 40.0;
    float x = fract(q.x) - 0.5, y = fract(q.y);
    c += vec3(0.16, 0.21, 0.32) * uRain * step(0.72, hash(vec2(column, floor(q.y)))) * exp(-x * x * 40.0) * smoothstep(1.0, 0.7, y) * smoothstep(0.35, 0.7, y);
  }
  if (uSnow > 0.0) {
    for (int k = 0; k < 2; k++) {
      float cell = 26.0 + 20.0 * float(k);
      vec2 q = vAt + vec2(sin(uTime * 0.4 + vAt.y * 0.02) * 7.0, -uTime * (17.0 + 9.0 * float(k)));
      vec2 id = floor(q / cell);
      vec2 d = q - (id + 0.2 + 0.6 * vec2(hash(id + 2.0), hash(id + 9.0))) * cell;
      c += vec3(0.62, 0.70, 0.85) * uSnow * step(hash(id + 4.0), 0.6) * exp(-dot(d, d) / (1.6 + 2.4 * float(k)));
    }
  }
  c += vec3(0.42, 0.52, 0.86) * uFlash * (0.5 + 0.8 * gray);
  oColor = vec4(c, 1.0);
}
