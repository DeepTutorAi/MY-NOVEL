#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec3 vPos; in vec3 vNor; in float vRound; in float vShade; flat in vec4 vTower; flat in vec3 vTier; flat in float vKind;
out vec4 oColor;
uniform sampler2D uNoise;
uniform sampler2DArray uDrawn;       // the figures as lit windows
uniform vec3 uFigure;                // layer, strength, lowest storey
uniform vec3 uFigureCol;
uniform vec4 uGlint;                 // a glint that runs over the facades: place, age, strength
uniform float uLively;               // rooms behind the near windows
//AIR
//SKY
//PLAIN
const float STOREY = 3.9; const vec2 DRAWN = vec2(21., 27.);
// Share of a pixel covered by a stripe of width w at the edges of a unit cell.
float stripes(float x, float w, float fw) {
  fw = max(fw, 1e-4); vec2 t = x + vec2(-.5, .5) * fw, f = fract(t); vec2 s = floor(t) * w + min(f, w * .5) + max(f - (1. - w * .5), 0.); return clamp((s.y - s.x) / fw, 0., 1.);
}
// A lit room: a lamp with its pool of light, shelves or a picture, a plant by the glass, blinds and curtains. Returns its light, and in a the bars of the frame.
vec4 room(vec2 cell, vec2 fw, vec2 bay, vec3 T, vec3 N, vec3 d, float run, float seed) {
  vec2 rid = vec2(floor(cell.x / run), floor(cell.y)), h1 = hash22(rid + seed * 171.), h2 = hash22(rid + seed * 71. + 3.), h3 = hash22(floor(cell) + seed * 37.); float soft = max(fw.x * bay.x, .02);
  vec3 box = vec3(bay.x * run, bay.y, 5.5), q = vec3(fract(cell.x / run) * box.x, fract(cell.y) * box.y, 0.), w = vec3(dot(d, T), d.y, max(-dot(d, N), .04));
  vec3 t = (step(0., w) * box - q) / (w + vec3(1e-5)); float m = min(t.x, min(t.y, t.z)); vec3 h = q + w * m, at = box * vec3(.22 + .56 * h1.x, .60, .30 + .4 * h1.y);
  float fall = 1. / (1. + .20 * dot(h - at, h - at)), tone = .62;
  if (m == t.y) tone = w.y > 0. ? .95 : .30;
  else if (m == t.z) { tone = .78;
    if (h2.x > .55) { float side = smoothstep(0., soft, h.x - box.x * .08) * smoothstep(0., soft, box.x * .62 - h.x), up = h.y / .58; vec2 bk = vec2(floor(h.x / .27), floor(up)); tone = mix(tone, mix(.16, .30 + .65 * hash2(bk + 3.7), step(fract(up), .45 + .4 * hash2(bk + rid)) * smoothstep(0., .12, fract(up))), side * step(.6, h.y) * step(h.y, 2.9)); }
    else { vec2 e = abs(h.xy - vec2(box.x * h2.y, 2.1)) - vec2(.75, .5); tone *= 1. - .55 * smoothstep(soft, 0., max(e.x, e.y)); }
  }
  vec2 dl = (q + w * (at.z / w.z)).xy - at.xy; float shade = smoothstep(.30 + soft, .30, length(dl * vec2(1., 1.5))), cord = smoothstep(.02 + soft, .02, abs(dl.x)) * step(0., dl.y) * .5;
  vec3 c = mix(vec3(1., .66, .36), vec3(1., .96, .90), smoothstep(.25, .9, fall)) * (tone * fall * 1.35 * (1. - cord) + shade * 2.6);
  vec2 dp = (q + w * (.6 / w.z)).xy - vec2(box.x * (.12 + .76 * h2.y), 1.25); float leaf = (.42 + .34 * h1.x) * (.55 + .45 * abs(sin(atan(dp.x, dp.y) * (2.5 + 2. * h2.x) + h1.y * 6.))) - length(dp - vec2(0., -.05)); c *= 1. - .86 * smoothstep(-soft, soft, leaf) * step(.62, h1.y);
  float g = fract(cell.x), y = fract(cell.y), drop = step(h3.x, .42) * (.16 + .5 * h3.y), slat = .62 + .38 * smoothstep(.35, .65, abs(fract(y * bay.y / .16) - .5) * 2.); c = mix(c, vec3(1., .80, .58) * .52 * slat * (.6 + .6 * fall), smoothstep(1. - drop - fw.y, 1. - drop, y));
  c = mix(c, vec3(1., .74, .50) * (.46 + .16 * sin(g * 85.)), step(.72, h3.x) * smoothstep(fw.x, 0., g - (.20 + .22 * h3.y)));
  return vec4(c, max(clamp((.011 - abs(g - .5)) / fw.x + .5, 0., 1.), clamp((.009 - abs(y - .72)) / fw.y + .5, 0., 1.)));
}
void main() {
  vec3 N = normalize(vNor), P = vPos, toP = P - vec3(0., uSunCol.w, 0.); float dist = length(toP); vec3 d = toP / dist, c;
  // What the clouds cover takes the colour of the clouds, so a tower rises out of them without a seam.
  vec4 cover = uPlainHere > .0 ? plainAt(gl_FragCoord.xy) : vec4(0.); float under = cover.a * smoothstep(22., -14., P.y - uHazeSun.w - 30. * (texture(uNoise, P.xz * .0011).r - .5) - 14.);
  if (under > .996) { oColor = vec4(sound(cover.rgb), 1.); return; }
  float seed = vTower.x, style = vTower.y, foot = vTier.x, top = vTier.y;
  float ao = mix(.42, 1., smoothstep(0., 9., P.y - foot)) * mix(.35, 1., smoothstep(0., 170., P.y)), lit = smoothstep(-24., 30., P.y - vShade);
  vec3 ambient = (uDome.rgb * mix(.32, 1., N.y * .5 + .5) * .7 + sky(normalize(vec3(N.x, max(N.y, .10), N.z))) * .55) * ao;
  float street = exp(-P.y / 46.) * uNight.w;
  if (vKind == 1.) {
    float g = texture(uNoise, P.xz * .06 + seed * 3.).r; c = mix(vec3(.10, .13, .09), vec3(.30, .28, .27), smoothstep(.40, .5, g)) * (ambient * 1.3 + uSunCol.rgb * max(dot(N, uSun.xyz), 0.) * lit);
  } else if (vKind == 3.) {
    c = vec3(.34, .32, .33) * (ambient + uSunCol.rgb * max(dot(N, uSun.xyz), 0.) * lit);
  } else {
    vec2 bay = vec2(vTower.z, STOREY), cell = vec2(vRound, P.y) / bay, fw = clamp(fwidth(cell), 1e-4, 4.);
    bool fins = style < .5, slabs = style > .5 && style < 1.5 || style > 2.5;
    float mw = fins ? .16 : slabs ? .07 : .22, sp = fins ? .26 : slabs ? .34 : .20, mull = stripes(cell.x, mw, fw.x), slab = stripes(cell.y, sp, fw.y), glass = (1. - mull) * (1. - slab);
    vec3 T = normalize(vec3(N.z, 0., -N.x));
    // Homes light up room by room, offices in long runs, and every tower keeps its own hours.
    float kind = fract(seed * 7.31), run = kind < .55 ? 2. + floor(fract(seed * 11.3) * 2.) : 9. + floor(kind * 14.);
    float near = uLively * smoothstep(.12, .05, max(fw.x, fw.y)); vec4 inside = vec4(1., 1., 1., 0.);
    if (near > 0.) { inside = room(cell, fw, bay, T, N, d, run, seed); inside = mix(vec4(1., 1., 1., 0.), inside, near); }
    // The two broad towers hold a figure round the storey the reader looks at.
    float drawn = 0., quiet = 1.;
    if (style > 3.5 && uFigure.y > 0.) {
      vec2 at = vec2(floor(cell.x) - vTower.w + 10., floor(cell.y) - uFigure.z); float order = hash2(at + 7.); float on = smoothstep(order * .8, order * .8 + .2, uFigure.y);
      quiet = 1. - .82 * on;
      if (all(greaterThanEqual(at, vec2(0.))) && all(lessThan(at, DRAWN)) && dot(N.xz, -normalize(P.xz)) > .2) drawn = texelFetch(uDrawn, ivec3(ivec2(at), int(uFigure.x)), 0).r * on;
    }
    // Panes far off are read in larger blocks, so that windows stay points of light and never turn to noise.
    float k = max(0., log2(max(fw.x, fw.y) * 1.5)), k0 = floor(k), kf = k - k0; vec3 refl = vec3(0.), emit = vec3(0.);
    float skyline = 210. + 160. * texture(uNoise, vec2(atan(d.x, d.z) * .7, seed)).r;
    for (int i = 0; i < 2; i++) {
      float s = exp2(k0 + float(i)), wgt = i == 0 ? 1. - kf : kf; if (wgt < .01) continue;
      vec2 id = floor(cell / s), f = fract(cell / s), r = hash22(id + seed * 311.), tilt = (r - .5) * vec2(.030, .022) + (s < 1.5 ? (f - .5) * vec2(.018, .014) : vec2(0.));
      vec3 v = reflect(d, normalize(N + T * tilt.x + vec3(0., tilt.y, 0.)));
      // Below the skyline a pane shows the other towers: dark, hazy, with their own lights.
      vec3 re = mix(hazeCol(v) * .42 + vec3(1., .70, .42) * uNight.w * .35, sky(normalize(vec3(v.x, abs(v.y) + .015, v.z))), smoothstep(-.10, .16, v.y + (P.y - skyline) / 900.));
      float gl = clamp(dot(v, uSun.xyz), 0., 1.); re += uSunCol.rgb * lit * uPlay.y * (6. * smoothstep(.9990, .9998, gl) + .7 * pow(gl, 160.)) * step(vKind, 1.5);
      refl += re * wgt;
      // Lamps behind the glass.
      float real = id.x * s, fl = hash2(vec2(id.y, seed * 77.)), rm = hash2(vec2(floor(real / run), id.y) + seed * 13.), on = kind < .55 ? r.x * .14 + fl * .16 + rm * .70 : r.x * .10 + fl * .35 + rm * .55;
      float share = uNight.y * mix(.60, 1.45, fract(seed * 3.77)) * (style > 2.5 && style < 3.5 ? 1.5 : 1.) * mix(1.25, .8, smoothstep(0., 260., P.y)), lamp = smoothstep(share + .012, share - .012, on) * quiet;
      vec3 warm = mix(mix(vec3(1., .50, .17), vec3(1., .74, .44), hash2(id + 3.)), vec3(.72, .86, 1.), step(.95, hash1(rm * 91.)) * .8);
      if (style > 2.5 && style < 3.5) warm = mix(warm, P.x < 0. ? vec3(.34, .22, 1.) : vec3(.20, .62, 1.), .8);
      float ceil0 = s < 1.5 ? mix(.55, 1.45, f.y) * (.75 + .5 * smoothstep(.5, .1, abs(f.x - .5))) : 1., own = mix(.20 + 2.1 * pow(r.y, 4.), .62 + .5 * hash1(rm * 57.), near) * (.55 + .8 * hash1(rm * 37.));
      emit += warm * lamp * mix(ceil0, 1., near) * inside.rgb * own * wgt * mix(1., .55, min(k, 3.) / 3.);
    }
    float F = .30 + .70 * pow(1. - clamp(-dot(d, N), 0., 1.), 4.);
    // A drawn window is a lamp by night and the sun on a pane by day.
    float day = 1. - uNight.x, twinkle = .86 + .14 * sin(uSun.w * 1.7 + hash2(floor(cell)) * 6.3); vec3 drawnCol = mix(uFigureCol * 1.15, vec3(1.75, 1.32, .78) + uFigureCol * .35, smoothstep(.35, .85, day)) * twinkle;
    vec3 pane = mix(vec3(.040, .052, .068) * ambient, refl, F) + emit * uNight.z * (1. - F * .6); pane = mix(pane, drawnCol, drawn);
    // Frames and slab edges: pale metal, with the fins catching light from the side.
    vec3 alb = fins ? vec3(.36, .33, .31) : slabs ? vec3(.46, .45, .46) : vec3(.27, .22, .19), side = normalize(N + T * (fract(cell.x + .5) - .5) * 5.);
    vec3 frame = alb * (ambient + uSunCol.rgb * lit * mix(max(dot(N, uSun.xyz), 0.), max(dot(side, uSun.xyz), 0.), mull * (1. - slab)) + vec3(1., .68, .40) * street * .5) + emit * uNight.z * .05;
    c = mix(frame, pane, glass * (1. - inside.a));
    // Light washing up from every terrace, and a line of light under each roof edge.
    float wash = exp(-(P.y - foot) / 13.) * step(20., foot) + .30 * exp(-max(top - P.y, 0.) / 2.2);
    c += (frame * .4 + alb * .35 + .02) * vec3(1., .70, .42) * wash * uNight.z * max(uNight.x, .12) * 1.5 * mix(.35, 1., 1. - glass);
    // The bright side of the sky wraps round the edges.
    vec2 dh = normalize(d.xz); c += (uLow.rgb * .4 + uHigh.rgb * .4 + uGlow.rgb * .35) * pow(1. - clamp(-dot(d, N), 0., 1.), 5.) * pow(max(dot(dh, normalize(uSun.xz)), 0.), 10.) * step(-.06, uSun.y) * .6;
    if (vKind == 2.) c += vec3(1., .66, .34) * uNight.z * (.10 + uNight.x) * .75 * glass * smoothstep(top + 1., top - 13., P.y);
    c += vec3(1., .66, .36) * street * .06;
    if (uGlint.w > 0.) { float ring = length((gl_FragCoord.xy - uGlint.xy) / uFrame.z) - uGlint.z * 900.; c += (uSunCol.rgb * .5 + mix(vec3(1., .72, .42), vec3(1., .95, .85), day) * .9) * glass * exp(-ring * ring / 5200.) * uGlint.w * (.3 + .9 * hash2(floor(cell / exp2(k0)) + seed)); }
  }
  c = throughAir(c, d, P.y, dist);
  oColor = vec4(sound(mix(c, cover.rgb, under)), 1.);
}
