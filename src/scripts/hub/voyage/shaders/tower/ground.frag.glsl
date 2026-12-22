#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform vec2 uPool;          // near and far edge of the water
uniform vec2 uMirrored;      // share of the window the mirrored picture covers; 1 while there is one
uniform sampler2D uWater;
uniform sampler2D uNoise;
uniform vec4 uRings[6];      // a touch on the water: place, age, strength
//AIR
//SKY
void main() {
  vec2 n = vUv * 2. - 1.; vec3 v = vec3(n.x * uView.x, (n.y - uProj.z) * uView.y, -1.); if (v.y > -1e-5) discard;
  float t = uSunCol.w / -v.y; vec3 P = v * t, d = normalize(v), c; float z = -P.z, dist = length(P); if (dist > 12000.) discard;
  if (z > uPool.x && z < uPool.y) {
    float far = 1. / (1. + dist * .012); vec2 w = P.xz * vec2(.030, .018) + uSun.w * vec2(.0021, .0032);
    vec2 g = (texture(uNoise, w).ba - .5) * vec2(.05, .034) + (texture(uNoise, w * 3.7 + .4).ba - .5) * .012;
    for (int i = 0; i < 6; i++) { vec4 r = uRings[i]; if (r.w <= 0.) continue; vec2 q = P.xz - r.xy; float l = length(q), wave = l - r.z * 5.5; g += q / max(l, .1) * cos(wave * 3.4) * exp(-wave * wave * .45) * r.w * .055 / (1. + r.z * 1.2); }
    if (uHorizon.w > .01) for (int i = 0; i < 2; i++) { // rain
      float k = i == 0 ? .75 : .42; vec2 q = P.xz * k + float(i) * 7.7, id = floor(q); vec2 r = hash22(id); float age = fract(uSun.w * (.7 + .5 * r.x) + r.y); vec2 e = fract(q) - .5 - (hash22(id + floor(uSun.w * (.7 + .5 * r.x) + r.y)) - .5) * .5; float l = length(e), wave = l - age * .42; g += e / max(l, .02) * cos(wave * 60.) * exp(-wave * wave * 900.) * (1. - age) * .05 * uHorizon.w * smoothstep(90., 20., dist);
    }
    vec2 uv = vec2(vUv.x, vUv.y / uMirrored.x) + vec2(g.x * .22, g.y * 1.5) * (.35 + far) / vec2(1., uMirrored.x); vec3 r = vec3(0.); float spread = (.0020 + .009 * far) * (1. + 6. * abs(g.y) * 10.) / uMirrored.x;
    if (uMirrored.y > .5) { for (int i = 0; i < 5; i++) r += textureLod(uWater, vec2(uv.x, clamp(uv.y + (float(i) - 2.) * .5 * spread, .002, .998)), 0.).rgb; r /= 5.; } else r = horizonCol(d) * .5;
    c = r * mix(.03 + .97 * pow(1. + d.y, 5.), 1., .38) + vec3(.0016, .0030, .0060);
  } else {
    // Streets and gardens between the towers.
    vec2 s = mat2(.94, .34, -.34, .94) * P.xz / 118., fw = fwidth(s) + 1e-4, a = abs(fract(s) - .5), line = smoothstep(.034 + fw, .016 - fw * .2, .5 - a) / (1. + fw * 6.);
    float lamps = max(line.x, line.y) * smoothstep(.36, .62, texture(uNoise, P.xz * .0016).r) * (.35 + 1.6 * texture(uNoise, P.xz * .011).g);
    c = vec3(.030, .036, .040) * uDome.rgb * (1. + 1.4 * texture(uNoise, P.xz * .0012).r) + vec3(1., .60, .28) * lamps * uNight.w * 5.;
    // The quay in front: wet granite under the trees, with a low line of light along its edge.
    float quay = smoothstep(uPool.y + 90., uPool.y + 60., z) * step(uPool.y, z) * smoothstep(120., 60., uSunCol.w);
    c = mix(c, vec3(.05, .046, .044) * (uDome.rgb + vec3(1., .62, .32) * uNight.x * (.30 + 1.1 * texture(uNoise, P.xz * vec2(.004, .011)).r)), quay);
    c = throughAir(c, d, 0., dist) + vec3(1., .64, .32) * uNight.x * .5 * quay * smoothstep(1.2, .3, z - uPool.y);
  }
  oColor = vec4(sound(c), 1.);
}
