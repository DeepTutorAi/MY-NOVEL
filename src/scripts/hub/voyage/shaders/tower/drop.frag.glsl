#version 300 es
precision highp float;
in vec2 vC; flat in float vR; out vec4 oColor;
uniform sampler2D uScene, uDisc, uWide;
//AIR
//FINISH
// A drop holds the whole view upside down, with a bright rim below and a small highlight above.
void main() {
  vec2 c = vC; c.x *= 1. - .30 * c.y * smoothstep(4., 7., vR); float a = atan(c.y, c.x), l = length(c) * (1. + .05 * sin(a * 3. + vR) + .04 * sin(a * 5. + vR * 7.)), cov = clamp((1. - l) * vR + .5, 0., 1.); if (cov <= 0.) discard;
  vec2 n = vec2(c.x, -c.y) / max(length(c), 1e-3) * min(l, 1.), uv = gl_FragCoord.xy / uFrame.xy, k = vec2(150., 170.) * uFrame.z / uFrame.xy, at = clamp(uv - n * k * (.6 + .5 * l), .004, .996);
  vec3 wide = texture(uWide, uv).rgb, held = mix(texture(uScene, at).rgb, texture(uDisc, at).rgb, .45), air = texture(uWide, clamp(uv - n * k * 1.5, .004, .996)).rgb;
  float bright = max(dot(wide, vec3(.3, .5, .2)), .012); vec3 body = held * 1.35 + air * .55;
  body *= 1.05 - .55 * smoothstep(.62, .98, l) * smoothstep(.25, -.6, -n.y);                      // the upper rim turns the light away
  body += (air * 1.1 + wide * .9 + bright * .8) * smoothstep(.58, .97, l) * smoothstep(.10, -.85, n.y);  // the lower rim gathers it
  body += (wide * 2.4 + bright * 3. + .05) * smoothstep(.30, .08, length((n - vec2(-.34, .46)) * vec2(1., 1.25)));
  oColor = vec4(finish(body, gl_FragCoord.xy) * cov, cov);
}
