// The plain of clouds under the eye, one picture that keeps its place under the horizon. What lies closer than
// the picture reaches is the same picture again, larger, so that no window is too tall for it.
uniform sampler2D uPlain; // square roots of: dome, sun behind, sun from the left; coverage
uniform float uPlainHere;
const vec4 PLAIN = vec4(.84, .045, .345, .285); // half its width, its top over the horizon, its height, how far it reaches below: all in the picture plane
vec4 plainAt(vec2 frag) {
  vec2 p = vec2((frag.x / uFrame.x * 2. - 1.) * uView.x, (frag.y / uFrame.y * 2. - 1. - uProj.z) * uView.y);
  // It grows as the lift sinks towards it.
  float wide = max(1., uView.x / PLAIN.x) * (1. + .8 * smoothstep(170., 0., uSunCol.w - uHazeSun.w)), k = uView.w * wide, low = -p.y / k, close = max(2.2, (1. + uProj.z) * uView.y / k / PLAIN.w);
  float lod = log2(float(textureSize(uPlain, 0).x) * uView.x / (uFrame.x * PLAIN.x * wide)), x = p.x / (PLAIN.x * wide) * .5, near = smoothstep(.13, .26, low);
  vec4 t = low > -PLAIN.y ? textureLod(uPlain, vec2(x + .5, 1. - (PLAIN.y + min(low, PLAIN.w)) / PLAIN.z), max(lod, 0.)) : vec4(0.);
  if (near > 0.) t = mix(t, textureLod(uPlain, vec2(.70 - x / close, 1. - (PLAIN.y + low / close) / PLAIN.z), max(lod - log2(close), 0.)), near);
  vec3 s = t.rgb * t.rgb * 2.5; s.g *= mix(min(s.g, 1.3) * .85, 1., uGlow.w); vec3 d = normalize(vec3(p, -1.)); vec2 f = normalize(d.xz), u = normalize(uSun.xz);
  float back = clamp(dot(f, u), 0., 1.), side = f.x * u.y - f.y * u.x, toward = pow(back, mix(46., 12., uGlow.w));
  vec3 c = uDome.rgb * s.r * 1.5 + uSunCol.rgb * (s.g * (.10 * back + 1.05 * toward) + s.b * max(-side, 0.) * .8 + s.r * .16 * (1. - back)) + uGlow.rgb * vec3(1., .82, .55) * s.g * pow(back, 90.) * .9;
  // It melts into the horizon.
  c = mix(c, horizonCol(d) * .92, smoothstep(.10, .0, max(low, 0.)) * .82);
  return vec4(c, t.a * uPlainHere);
}
