in vec2 vUv;
out vec4 oColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomGain;
uniform vec4 uWords[5];  // middle and half size in css px of the words that stand on the scene; size 0 is none

/** Light a letter can stand on: about 5 to 1 against the page's softest ink. */
const float WORDS_MAX = 0.036;
const float WORDS_SHADE = 64.0;

void main() {
  vec3 c = texture(uScene, vUv).rgb + texture(uBloom, vUv).rgb * uBloomGain;
  c = 1.0 - exp(-c * 2.5);
  vec2 p = inWindow(vUv), q = p / uView.xy - 0.5;
  c *= 1.0 - 0.28 * dot(q, q);
  for (int i = 0; i < 5; i++) {
    if (uWords[i].z <= 0.0) continue;
    float near = 1.0 - smoothstep(0.0, WORDS_SHADE, length(max(abs(p - uWords[i].xy) - uWords[i].zw, 0.0)));
    float bright = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // Only what is bright gives way, as if thin cloud passed over it; the dark stays.
    c *= mix(1.0, (WORDS_MAX + (bright - WORDS_MAX) * 0.05) / max(bright, WORDS_MAX), near * step(WORDS_MAX, bright));
  }
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  c += (h1(gl_FragCoord.x + gl_FragCoord.y * 1931.0) - 0.5) / 255.0;
  oColor = vec4(c, 1.0);
}
