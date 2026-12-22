#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform float uFlip;
uniform vec4 uRing;      // centre and radii in the picture plane
uniform vec4 uRingLit;   // light on the ring; left of w it stands in the Earth's shadow
uniform vec4 uFall;      // a shooting star: place in the picture plane, how far through its fall, length
uniform float uSignal;   // a light that runs along the ring, 0 to 1, or less than 0
uniform sampler2D uNoise;
//AIR
//SKY
vec3 stars(vec3 d) {
  vec3 c = vec3(0.); vec2 s = vec2(atan(d.x, -d.z), d.y);
  for (int i = 0; i < 3; i++) {
    float k = 90. + 80. * float(i); vec2 p = s * k + float(i) * 17.3, id = floor(p), r = hash22(id); if (r.x > .085) continue;
    vec2 o = (hash22(id + 41.) - .5) * .7 + .5; float far = length(fract(p) - o) / (k * uView.z);
    float twinkle = 1. + .22 * sin(uSun.w * (1.1 + 2. * r.y) + r.x * 900.);
    c += (pow(r.y, 9.) * 2.4 + pow(r.y, 2.) * .22 + .02) * twinkle * exp(-far * far * 1.5) * mix(vec3(.72, .82, 1.), vec3(1., .86, .7), hash2(id + 9.));
  }
  return c;
}
void main() {
  vec2 n = vUv * 2. - 1.; vec3 v = vec3(n.x * uView.x, (n.y - uProj.z) * uView.y, -1.); if (uFlip > .5) v.y = -v.y;
  vec3 d = normalize(v), c = skyBase(d); float h = max(d.y, 0.), az = atan(d.x, -d.z), mu = clamp(dot(d, uSun.xyz), 0., 1.);
  // High cirrus, combed by the wind, lit from under the horizon.
  vec2 cp = vec2(az * .9 + h * .5 + uSun.w * .0006, h * 1.7); float w = texture(uNoise, cp * .23).r, w2 = texture(uNoise, cp * vec2(.61, .90) + w * .22).g;
  float cir = smoothstep(.40, .74, w * .66 + w2 * .36) * smoothstep(.004, .06, h) * exp(-h * 1.2);
  c += cir * (uHigh.rgb * mix(.18, 1., uGlow.w) * (.06 + .5 * pow(mu, 40.)) + uLow.rgb * mix(.25, 1., uGlow.w) * (.02 + .3 * pow(mu, 70.)) + uHorizon.rgb * .13) * (1. - uNight.x * .7);
  if (uNight.x > .001 && d.y > 0.) {
    float mw = exp(-pow((h - .30 - az * .42) / .11, 2.)) * (.25 + 1.1 * texture(uNoise, vec2(az * .5 + h * .7, h * 1.2 - az * .4)).r);
    c += (stars(d) * (1. - smoothstep(.90, .985, mu) * step(0., uSun.y)) * (1. + mw * .8) * .85 + vec3(.052, .062, .105) * mw) * uNight.x * smoothstep(0., .12, h) * (1. - cir * .7);
  }
  // The clouds' ceiling from below, with gaps that let the light down.
  if (uLow.w > .001 && d.y > 0.) {
    float t = (uHaze.w - uSunCol.w + 40.) / max(d.y, .012); vec2 q = d.xz * t / 5200. + uSun.w * .0008; float lump = texture(uNoise, q).r * .6 + texture(uNoise, q * 2.7 + .3).g * .3 + texture(uNoise, q * 7.1).r * .14;
    float body = smoothstep(.36, .56, lump), thin = smoothstep(.62, .44, lump); vec3 under = mix(uHaze.rgb * .78, uDome.rgb * .55 + uHorizon.rgb * .35, thin) + uSunCol.rgb * thin * (.05 + .20 * pow(mu, 3.));
    c = mix(c, mix(under, horizonCol(d), exp(-h * 9.)), body * uLow.w * smoothstep(.0, .05, h));
  }
  if (d.y < 0.) c = horizonCol(d);
  // The aureole crosses the horizon, so that no line shows there.
  c += uGlow.rgb * vec3(1., .84, .58) * (.75 * pow(mu, 700.) + 1.1 * pow(mu, 3200.)) * exp(min(d.y, 0.) * 45.);
  if (uSun.z < 0.) {
    vec2 from = d.xy / max(-d.z, .05) - uSun.xy / max(-uSun.z, .05); float wide = mix(1., 1.25, uGlow.w) * .0076, disc = smoothstep(wide, wide * .84, length(from * vec2(1., 1.06))), veil = smoothstep(.35, .7, texture(uNoise, vec2(az * 1.8, h * 34.)).r);
    vec3 hot = mix(vec3(3.2, 1.15, .34), vec3(5.4, 4.3, 2.9), clamp(uGlow.g / max(uGlow.r, 1e-3) * 1.6 - .55, 0., 1.));
    c = mix(c, mix(hot, hot * mix(vec3(1., .84, .62), vec3(.8, .55, .35), uGlow.w), smoothstep(.007, -.007, d.y - uSun.y)) * mix(1., .7, veil), disc * min(1., uGlow.r * 3.) * (1. - .85 * uHorizon.w) * smoothstep(-.004, .004, d.y) * (1. - uLow.w));
  }
  // The orbital ring, an ellipse in the picture: a ribbon that widens overhead, a hairline beside it, stations along it.
  vec2 q = vec2(d.x, d.y) / max(-d.z, .05), r = (q - uRing.xy) / uRing.zw; float len = length(r), e = (len - 1.) * len / max(length(r / uRing.zw), 1e-4) / uView.z;
  if (abs(e) < 12. && q.y > 0.) {
    float rise = clamp(q.y / uRing.w, 0., 1.), wide = mix(.55, 1.35, rise) * uFrame.z * .8, turn = atan(r.y, r.x), along = turn * 26., seg = fract(along), node = smoothstep(.09, .05, abs(seg - .5)) * step(.5, hash1(floor(along)));
    float rib = clamp(wide - abs(e) + .5, 0., 1.) * (.7 + .3 * step(.03, seg)), hair = .4 * clamp(1. - abs(e + wide * 3.6), 0., 1.);
    rib = max(rib, node * clamp(wide * 2. - abs(e) + .5, 0., 1.)); float lit = smoothstep(uRingLit.w - .10, uRingLit.w + .10, q.x);
    vec3 ring = mix(vec3(.035, .050, .085) + vec3(1., .70, .40) * node * .30 * uNight.x, uRingLit.rgb, lit); float run = uSignal < 0. ? 0. : exp(-pow((turn / 3.14159 - 1. + uSignal) * 26., 2.));
    c = mix(c, ring + vec3(1., .86, .66) * run * 1.6, min(rib + hair, 1.) * (1. - .5 * cir) * smoothstep(0., .05, q.y) * (1. - uLow.w));
  }
  if (uFall.z > 0.) { vec2 g = q - uFall.xy; float along = dot(g, vec2(-.83, .55)), off = abs(dot(g, vec2(.55, .83))) / uView.z; c += vec3(.8, .9, 1.) * 1.4 * step(0., along) * exp(-along / uFall.w * 5.) * exp(-off * off * .7) * sin(uFall.z * 3.1416); }
  c = mix(c, hazeCol(d) * (1. + .35 * h), uMiddle.w * .94); // inside the deck there is no sky
  oColor = vec4(sound(c), 1.);
}
