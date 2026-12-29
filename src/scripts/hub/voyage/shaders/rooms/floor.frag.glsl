// The floor: dark boards under many coats of lacquer. It shows the mirror picture, moved by the slight waves of every
// board: not at all where a wall stands on it, more the farther away the mirrored thing is.
in vec3 vAt;
out vec4 oColor;
uniform sampler2D uMirror;   // the rooms upside down, with their distance
uniform vec4 uLens;

void main() {
  vec3 way = vAt - uEye;
  float reach = length(way);
  vec3 ray = way / way.z;
  int season = clamp(int(floor((vAt.z - FIRST_Z + DEPTH) / DEPTH)), 0, 3);
  float board = mod(vAt.x, 0.42), wide = fwidth(vAt.x), seam = smoothstep(0.006 + wide, 0.0025, min(board, 0.42 - board));
  vec2 wave = (vec2(vn(vAt.xz * vec2(7.0, 1.6)), vn(vAt.xz * vec2(7.0, 1.6) + 9.0)) - 0.5) * 0.014 + (h1(vec2(floor(vAt.x / 0.42), 3.0)) - 0.5) * vec2(0.012, 0.0);
  // Screen units moved for each unit of the wave; the mirrored ray goes on from the floor.
  vec2 screen = (ray.xy - uLens.zw) * uLens.xy;
  vec2 move = (vec2(wave.x, 0.0) - ray.xy * vec2(1.0, -1.0) * wave.y) * length(ray) * uLens.xy;
  vec2 uv = screen * 0.5 + 0.5;
  float far = max(texture(uMirror, uv).a, reach);
  float past = 1.0 - reach / far;
  uv += move * past * 0.5;
  // Reflections grow softer with distance, downwards more than sideways.
  vec2 blur = vec2(0.0012, 0.0045) * past;
  vec3 seen = texture(uMirror, uv).rgb * 0.4 + (texture(uMirror, uv + blur).rgb + texture(uMirror, uv - blur).rgb + texture(uMirror, uv + blur * vec2(-1.0, 1.0)).rgb + texture(uMirror, uv - blur * vec2(-1.0, 1.0)).rgb) * 0.15;
  float shine = 0.20 + 0.80 * pow(1.0 - clamp(-way.y / reach, 0.0, 1.0), 4.0);
  vec3 wood = mix(vec3(0.040, 0.016, 0.010) * airTone(season) * (0.7 + 0.6 * vn(vAt.xz * vec2(26.0, 1.4))), vec3(0.006), seam * 0.7);
  oColor = vec4(wood + haze(vAt) + seen * shine * 0.78 * (1.0 - seam * 0.7), 1.0);
}
