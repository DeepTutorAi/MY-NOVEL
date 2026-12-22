in vec2 vUv;
out vec4 oColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomGain;
uniform sampler2D uLamps;
uniform vec3 uCandle;
uniform vec4 uWindow;     // page y of the reader's window and its height, how far the words' shade reaches, spare
uniform vec4 uWords[5];   // middle and half size in page px of the words that stand on the scene; size 0 is none

/** Light a letter can stand on: about 5 to 1 against the page's softest ink. */
const float WORDS_MAX = 0.042;

void main() {
  vec3 c = texture(uScene, vUv).rgb;
  c += texture(uBloom, vUv).rgb * uBloomGain;
  c += uCandle * vec3(1.02, 0.90, 0.68) * texture(uLamps, vUv).a;

  vec2 page = vec2((vUv.x - 0.5) * uView.x, uView.z + (1.0 - vUv.y) * uView.y);
  vec2 q = vec2(page.x / uView.x, (page.y - uWindow.x) / uWindow.y - 0.5);
  c *= 1.0 - 0.22 * pow(clamp(length(q * vec2(1.15, 1.0)) * 1.35 - 0.35, 0.0, 1.0), 1.5);

  // The same print as the approved pictures: a soft shoulder, a touch more colour, a gentle curve.
  c = 1.0 - exp(-c * 1.45);
  float l = dot(c, vec3(1.0 / 3.0));
  c = clamp(l + (c - l) * 1.08, 0.0, 1.0);
  for (int i = 0; i < 5; i++) {
    if (uWords[i].z <= 0.0) continue;
    vec2 past = max(abs(page - uWords[i].xy) - uWords[i].zw, 0.0);
    float near = 1.0 - smoothstep(0.0, uWindow.z, length(past));
    float bright = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // Only what is bright gives way, as if thin cloud passed over it; the dark stays.
    c *= mix(1.0, (WORDS_MAX + (bright - WORDS_MAX) * 0.05) / max(bright, WORDS_MAX), near * step(WORDS_MAX, bright));
  }
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  c += 0.16 * (c * c * (3.0 - 2.0 * c) - c);
  float grain = hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 71.7) - 1.0;
  oColor = vec4(c + grain / 255.0, 1.0);
}
