#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform sampler2D uRays;
uniform vec4 uGrade;        // exposure, bloom, rays, time
uniform vec3 uRayTone;
uniform vec4 uWords[7];     // boxes of words that stand on the scene: middle, half size, in screen shares
uniform vec3 uFrame;        // aspect, rain, darkness of the lower edge
uniform vec2 uEdges;        // one texel of the scene, 0 for no smoothing

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec4 raw = texture(uScene, vUv);
  vec3 c = raw.rgb;
  if (uEdges.x > 0.0) {
    // Stone and petals are real geometry: their steps are smoothed along the edge.
    vec3 a = texture(uScene, vUv + vec2(-0.5, -0.5) * uEdges).rgb;
    vec3 b = texture(uScene, vUv + vec2(0.5, -0.5) * uEdges).rgb;
    vec3 d = texture(uScene, vUv + vec2(-0.5, 0.5) * uEdges).rgb;
    vec3 e = texture(uScene, vUv + vec2(0.5, 0.5) * uEdges).rgb;
    vec4 l = sqrt(vec4(dot(a, vec3(0.333)), dot(b, vec3(0.333)), dot(d, vec3(0.333)), dot(e, vec3(0.333))));
    float span = max(max(l.x, l.y), max(l.z, l.w)) - min(min(l.x, l.y), min(l.z, l.w));
    c = mix(c, (a + b + d + e) * 0.25, 0.75 * smoothstep(0.03, 0.14, span));
  }
  c += texture(uBloom, vUv).rgb * uGrade.y;
  c += uRayTone * texture(uRays, vUv).r * uGrade.z * (1.0 - 0.8 * raw.a);
  if (uFrame.y > 0.0) {
    vec2 p = vec2(vUv.x * uFrame.x, vUv.y);
    float fall = 0.0;
    for (int i = 0; i < 3; i++) {
      float s = 26.0 + 17.0 * float(i);
      vec2 g = vec2(p.x * s + p.y * 1.6, p.y * s * 0.055 + uGrade.w * (1.9 - 0.35 * float(i)));
      float r = hash(floor(g) + float(i) * 9.0);
      vec2 f = fract(g) - 0.5;
      fall += step(0.80, r) * smoothstep(0.045, 0.0, abs(f.x + (r - 0.9) * 3.0)) * smoothstep(0.5, 0.0, abs(f.y)) * (1.0 - 0.25 * float(i));
    }
    c += (uRayTone * 0.040 + c * 0.55) * fall * uFrame.y;
  }
  vec2 v = (vUv - 0.5) * vec2(1.05, 1.0);
  c *= 1.0 - 0.55 * smoothstep(0.30, 0.86, length(v));
  // Between the outer flowers the lower edge is dark grass: words stand there.
  c *= mix(1.0, smoothstep(-0.12, 0.30, vUv.y), uFrame.z * (1.0 - 0.75 * smoothstep(0.34, 0.44, abs(vUv.x - 0.5))));
  c = pow(film(c * uGrade.x), vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.30);
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  c += vec3(0.008, 0.005, 0.018) * (1.0 - l) * (1.0 - l);
  // Bright things behind bare words are held back, and the dark is wide and soft like the shade of a crown.
  float keep = 1.0;
  float peak = max(l, max(c.r, max(c.g, c.b)) * 0.85);
  for (int i = 0; i < 7; i++) {
    vec4 w = uWords[i];
    if (w.z <= 0.0) continue;
    vec2 d = max(abs(vUv - w.xy) - w.zw, 0.0) * vec2(uFrame.x, 1.0);
    float limit = mix(1.0, 0.245, 1.0 - smoothstep(0.0, 0.115, length(d)));
    if (peak > limit * 0.7) keep = min(keep, limit * (0.7 + 0.3 * (1.0 - exp(-(peak - limit * 0.7) / (limit * 0.3)))) / peak);
  }
  c = c * keep + (hash(gl_FragCoord.xy + fract(uGrade.w)) - 0.5) * (1.6 / 255.0);
  oColor = vec4(c, 1.0);
}
