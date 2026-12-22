// A baked piece in the light of this moment. Its picture is colour times light, and the light is kept in
// three parts: for pieces with their own place moon, candles and glow; for the walls light from above,
// from the left and from the right, which the candles nearby share out.
in vec3 vUv;
in vec2 vPage;
flat in vec4 vHow;
flat in vec4 vMore;
out vec4 oColor;
uniform sampler2DArray uColour;
uniform sampler2DArray uLight;
uniform sampler2D uLamps;      // light on the walls, its side, share of a strip's candles that burn, halo
uniform vec2 uPixel;
uniform vec3 uMoon;
uniform vec3 uCandle;
uniform vec3 uAirTop;
uniform vec3 uAirLow;
uniform float uPageEnd;
uniform float uGlow[16];       // 0 to 8 the medallions, 9 the violet book, 10 the great book, 11 the blue book

const float TOP = 2.5;

void main() {
  if (vHow.z > 4.5) {
    // Shade where the walls stand before the far hall, and under what stands on the floor.
    vec2 q = vUv.xy;
    float dark = vMore.x < 0.5 ? pow(1.0 - q.x, 2.2) : 1.0 - smoothstep(0.1, 1.0, length(q * 2.0 - 1.0));
    oColor = vec4(0.0, 0.0, 0.0, dark * vMore.z);
    return;
  }
  // The pieces are kept a little larger than they are drawn, so they are read a little sharper.
  vec4 a = texture(uColour, vUv, -0.7);
  if (a.a < 0.004) discard;
  vec3 colour = a.rgb * a.rgb * TOP;
  vec3 part = texture(uLight, vUv, -0.7).rgb;
  part = part * part * TOP;
  vec4 lamp = texture(uLamps, gl_FragCoord.xy * uPixel);
  float down = clamp(vPage.y / uPageEnd, 0.0, 1.0);
  vec3 c;
  float mode = vHow.z;
  if (mode > 2.5 && mode < 3.5) {
    // Only what shines, on top of what is there already.
    oColor = vec4(colour * part.b * uGlow[int(vMore.x)] * a.a, 0.0);
    return;
  }
  if (mode < 0.5 || mode > 3.5) {
    float burning = vMore.x > 0.5 || mode > 3.5 ? lamp.b : 1.0;
    c = colour * (uMoon * part.r + uCandle * part.g * burning + uCandle * part.r * lamp.r * 0.25);
    if (mode > 3.5) {
      float glow = mix(uGlow[9], mix(uGlow[10], uGlow[11], smoothstep(205.0, 245.0, vPage.x)), smoothstep(-205.0, -165.0, vPage.x));
      c += colour * part.b * glow;
    }
  } else if (mode < 1.5) {
    float side = clamp(lamp.g / max(lamp.r, 1e-4), -1.0, 1.0);
    float left = mix(part.g, part.b, vMore.w), right = mix(part.b, part.g, vMore.w);
    float warm = left * (0.5 - 0.5 * side) + right * (0.5 + 0.5 * side);
    // Stone and wood by the windows take the moon a little greyer than the air does.
    vec3 moon = mix(uMoon, vec3(dot(uMoon, vec3(0.3, 0.45, 0.25))), 0.34);
    c = colour * (uCandle * warm * lamp.r + moon * part.r * mix(0.62, 0.13, smoothstep(0.08, 0.5, down)));
  } else {
    c = colour * (uMoon * 0.35 + uCandle * lamp.r);
  }
  c *= vMore.z;
  vec3 air = mix(uAirTop, uAirLow, smoothstep(0.1, 0.9, down)) + uCandle * lamp.a * 0.35;
  c = mix(c, air, vHow.w);
  oColor = vec4(c * a.a, a.a);
}
