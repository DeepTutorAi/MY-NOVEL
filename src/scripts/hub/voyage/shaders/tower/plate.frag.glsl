#version 300 es
precision highp float;
in vec2 vUvp; in vec3 vPos; flat in float vGreen; out vec4 oColor;
uniform sampler2D uShares, uOwn;   // square roots: dome, sun left, sun behind, coverage; own lamps, light within, foliage
uniform vec4 uInner;               // colour of the light within; how far up it has climbed
uniform vec4 uGain;                // dome, sun, own lamps, whole
//AIR
//SKY
void main() {
  vec4 t = texture(uShares, vUvp); float a = t.a * uGain.w; if (a < .004) discard; vec3 o = texture(uOwn, vUvp).rgb;
  vec3 s = t.rgb * t.rgb * 2.5; o = o * o * vec3(4., 4., vGreen);
  vec3 toP = vPos - vec3(0., uSunCol.w, 0.); float dist = length(toP); vec3 d = toP / dist; vec2 u = normalize(uSun.xz), f = normalize(d.xz); float front = max(dot(u, f), 0.), side = max(f.y * u.x - f.x * u.y, 0.);
  vec3 c = uDome.rgb * s.r * uGain.x + uSunCol.rgb * uGain.y * (s.g * side + s.b * front) + mix(mix(vec3(1., .60, .28), vec3(1., .74, .46), clamp(o.r, 0., 1.)), vec3(.78, .90, .34), o.b * .8 * smoothstep(1.4, .5, o.r)) * o.r * uGain.z;
  c *= mix(vec3(1.), vec3(.80, 1.10, .66), o.b * smoothstep(1.4, .5, o.r));
  c += uInner.rgb * o.g * (.30 + .70 * smoothstep(uInner.w, uInner.w - .25, vUvp.y));
  oColor = vec4(sound(throughAir(c, d, vPos.y, dist)) * a, a);
}
