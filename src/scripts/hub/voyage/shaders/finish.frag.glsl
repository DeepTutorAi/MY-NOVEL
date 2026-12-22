#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomGain;
uniform sampler2D uShaft;
uniform float uAspect;
uniform float uRain;
uniform float uTime;
uniform vec4 uWords[5];   // centre and half size of the words that stand on the scene, in screen units; size 0 is none

/** Light a letter can stand on: about 5 to 1 against the page's softest ink. */
const float WORDS_MAX = 0.055;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float rain(vec2 uv, float scale, float speed) {
  uv = vec2(uv.x * uAspect + uv.y * 0.07, uv.y) * vec2(scale, scale * 0.055);
  float column = floor(uv.x);
  uv.y += uTime * speed + hash(vec2(column, 3.0)) * 40.0;
  float drop = hash(vec2(column, floor(uv.y)));
  float x = fract(uv.x) - 0.5;
  float y = fract(uv.y);
  return step(0.80, drop) * exp(-x * x * 90.0) * smoothstep(0.0, 0.3, y) * (1.0 - smoothstep(0.3, 0.62, y));
}

void main() {
  vec3 c = texture(uScene, vUv).rgb;
  if (uBloomGain > 0.0) {
    c += texture(uBloom, vUv).rgb * uBloomGain;
    c += texture(uShaft, vUv).rgb;
  }
  if (uRain > 0.0) c += vec3(0.055, 0.075, 0.095) * uRain * (rain(vUv, 150.0, 4.6) * 0.55 + rain(vUv + 0.37, 74.0, 3.7));

  // Filmic: a toe that lets the night be ink, a shoulder that keeps colour in the lights.
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= mix(0.68, 1.0, smoothstep(0.0, 0.020, l));
  c = c * (1.0 + c / 7.5) / (1.0 + c * 0.88);
  l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.16);
  c *= mix(vec3(0.90, 1.0, 1.10), vec3(1.03, 1.0, 0.96), smoothstep(0.015, 0.4, l));
  vec2 q = (vUv - vec2(0.5, 0.52)) * vec2(1.0, 0.86);
  c *= 1.0 - 0.58 * smoothstep(0.18, 0.86, dot(q, q) * 2.2);
  c = max(c, 0.0);
  // Behind words only the bright things give way, as if thin cloud passed over them; the dark stays.
  for (int i = 0; i < 5; i++) {
    if (uWords[i].z <= 0.0) continue;
    vec2 past = max(abs(vUv - uWords[i].xy) - uWords[i].zw, 0.0) * vec2(uAspect, 1.0);
    float near = 1.0 - smoothstep(0.0, 0.055, length(past));
    float bright = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= mix(1.0, (WORDS_MAX + (bright - WORDS_MAX) * 0.05) / max(bright, WORDS_MAX), near * step(WORDS_MAX, bright));
  }
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  // Triangular noise of one step hides the bands of an eight bit screen.
  float grain = hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 71.7) - 1.0;
  oColor = vec4(c + grain / 255.0, 1.0);
}
