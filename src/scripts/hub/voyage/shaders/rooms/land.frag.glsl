// The open country behind the last doors: a picture of the mountain before sunrise, with stars, drifting cloud and a
// sky that grows lighter for a reader who stays.
in vec3 vAt;
out vec4 oColor;
uniform sampler2D uLand;
uniform float uHere;      // 0..1: the picture comes when it has loaded
uniform float uDawn;

void main() {
  vec3 way = vAt - uEye;
  vec2 p = way.xy / way.z;
  vec2 uv = vec2(p.x / 2.2 + 0.5, 0.673 - p.y / 1.1);
  // The sea of cloud keeps moving, slowly and only below the mountain's foot.
  float sea = smoothstep(0.075, 0.02, p.y) * smoothstep(-0.34, -0.10, p.y);
  uv += sea * 0.004 * vec2(sin(p.y * 60.0 + uTime * 0.10) + 0.6 * sin(p.x * 9.0 - uTime * 0.07), 0.9 * sin(p.x * 14.0 + uTime * 0.12));
  vec3 c = pow(texture(uLand, uv).rgb, vec3(2.2)) * 1.8;
  vec3 plain = mix(vec3(0.95, 0.55, 0.42), vec3(0.09, 0.09, 0.24), smoothstep(0.0, 0.45, p.y));
  c = mix(plain, c, uHere);
  vec2 cell = p * 34.0, id = floor(cell), at = fract(cell) - 0.2 - 0.6 * h2(id);
  float night = smoothstep(0.24, 0.5, p.y) * (1.0 - 0.7 * uDawn), glow = h1(id + 5.0);
  c += night * step(0.55, glow) * smoothstep(0.045 + 0.05 * glow, 0.0, length(at)) * (0.55 + 0.45 * sin(uTime * (0.7 + glow) + glow * 40.0)) * vec3(0.85, 0.9, 1.0);
  float sun = exp(-(pow((p.x + 0.22) / 0.7, 2.0) + pow((p.y - 0.02) / 0.15, 2.0)));
  c *= 1.0 + 0.22 * uDawn;
  c += vec3(1.0, 0.52, 0.22) * sun * 0.42 * uDawn;
  oColor = vec4(c, 60.0);
}
