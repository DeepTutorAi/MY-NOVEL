// Tone, the quiet behind words that stand on the scene, and the last dither.
uniform vec4 uWords[6];      // boxes of words without a panel, css pixels, y down
uniform float uCaps[6];      // the most light behind each
uniform vec4 uShadow;        // the darker side of the sky behind the title: centre and reach
const float REACH[6] = float[6](290., 290., 290., 290., 136., 136.); // how softly each lets go, css pixels: wide in the open sky
vec3 finish(vec3 c, vec2 frag) {
  vec2 uv = frag / uFrame.xy, p = vec2(frag.x, uFrame.y - frag.y) / uFrame.z, q = (p - uShadow.xy) / uShadow.zw;
  float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, 1.06), 0.); c *= mix(vec3(1.), vec3(.44, .56, .74), exp(-dot(q, q)));
  l = max(dot(c, vec3(.2126, .7152, .0722)), 1e-4); float k = 1.;
  // Plain arithmetic: with exp() in here the driver took seconds over the loop.
  for (int i = 0; i < 6; i++) { vec2 v = max(max(uWords[i].xy - p, p - uWords[i].zw), 0.) / REACH[i]; float e = max(1. - dot(v, v), 0.); k = min(k, mix(1., uCaps[i] / (uCaps[i] + l), e * e * (i < 4 ? e : 1.))); }
  c = mix(vec3(l) * vec3(.60, .90, 1.36), c, mix(smoothstep(.10, .55, k), .3 + .7 * k, uNight.x)) * k; // what is dimmed turns to night, not to brown
  c = mix(c, .30 + .70 * (1. - exp(-(c - .30) / .62)), step(.30, c));
  vec2 o = uv - .5; c *= 1. - .30 * smoothstep(.30, .80, length(o * vec2(1.05, .85)));
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
  return c + (hash2(frag) + hash2(frag + 71.) - 1.) / 255.;
}
