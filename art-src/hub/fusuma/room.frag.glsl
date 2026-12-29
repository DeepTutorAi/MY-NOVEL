#version 300 es
// Four painted rooms in a row, read by one ray per pixel (a second one for the lacquered floor).
precision highp float; precision highp int; precision highp sampler2DArray;
uniform vec2 uRes; uniform float uFocal, uTime, uOpen[4], uHover; uniform vec3 uEye, uCandle; uniform vec2 uTurn; uniform sampler2DArray uPaint, uHigh, uGround; uniform vec4 uCalm[2]; uniform vec3 uHaze; uniform sampler2D uLand; uniform int uRoom;
out vec4 o;
const float A = 2.6, HD = 2.4, HC = 3.2, L = 5.2, Z0 = 3.2;
#define WZ(k) (Z0 + float(k) * L)
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.7)); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
struct Hit { float t; int m, s, layer; vec2 q; vec3 p, n, tx; float edge; };

// Which season's light: gold morning, bright noon, late amber, moonlit silver.
vec3 leafTone(int s) { return s == 3 ? vec3(.86, .88, .90) : s == 1 ? vec3(1., .78, .40) : s == 2 ? vec3(1., .70, .30) : vec3(1., .77, .38); }
vec3 airTone(int s) { return s == 3 ? vec3(.62, .74, .96) : s == 1 ? vec3(1., .93, .78) : s == 2 ? vec3(1., .82, .60) : vec3(1., .90, .76); }
float airGain(int s) { return s == 3 ? .92 : s == 1 ? 1.02 : s == 2 ? .80 : .98; }

Hit trace(vec3 ro, vec3 rd) {
  Hit h; h.t = 1e5; h.m = 0; h.s = 0; h.layer = 0; h.q = vec2(0); h.n = vec3(0, 0, -1); h.tx = vec3(1, 0, 0); h.edge = 1.; h.p = vec3(0);
  float sx = sign(rd.x), ts = (sx * A - ro.x) / rd.x, tf = rd.y < 0. ? -ro.y / rd.y : 1e5, tc = rd.y > 0. ? (HC - ro.y) / rd.y : 1e5;
  float t = min(ts, min(tf, tc));
  bool done = false;
  for (int k = 0; k < 4; k++) {
    float w = WZ(k), tz = (w - ro.z) / rd.z; if (done || tz < 0. || tz > t) continue;
    vec3 p = ro + rd * tz, pi = p + rd * (.05 / rd.z); float ax = abs(p.x), ai = abs(pi.x), shift = uOpen[k] * A * .5; bool top = p.y > HD, outer = ax >= A * .5;
    if (!top && !outer && ai < shift) continue;
    done = true; h.s = k; h.layer = k * 3 + 1; h.t = tz; h.p = p; if (top) { h.m = 5; h.q = p.xy; } else if (outer) { h.m = 1; h.q = vec2(p.x + A, p.y); h.edge = min(ax - A * .5, A - ax); } else { h.m = 1; h.p = pi; h.q = vec2(pi.x - (pi.x < 0. ? -1. : 1.) * shift + A, pi.y); h.edge = min(ai - shift, shift + A * .5 - ai); }
  }
  if (done) return h;
  vec3 p = ro + rd * t; if (p.z > WZ(3)) { h.m = 0; return h; }
  h.t = t; h.p = p; h.s = clamp(int(floor((p.z - (Z0 - L)) / L)), 0, 3); float along = p.z - (WZ(h.s) - L);
  if (t == ts) { h.m = p.y > HD ? 6 : 2; h.n = vec3(-sx, 0, 0); h.tx = vec3(0, 0, sx < 0. ? 1. : -1.); h.layer = h.s * 3 + (sx < 0. ? 0 : 2); h.q = vec2(sx < 0. ? along : L - along, p.y); float w = mod(along, L * .25); h.edge = min(w, L * .25 - w); }
  else if (t == tf) { h.m = 3; h.n = vec3(0, 1, 0); h.q = p.xz; } else { h.m = 4; h.n = vec3(0, -1, 0); h.q = p.xz; }
  return h;
}

vec3 env(vec3 r, int s) { float up = r.y; vec3 a = airTone(s); float band = exp(-pow((up - .42) / .26, 2.)); return a * (.30 + .75 * band + .10 * smoothstep(-.2, .6, up)) * airGain(s); }
float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (3.14159 * d * d); }

vec3 lampPos(int s, float side) { return vec3(side * 2.22, .47, WZ(s) - 1.75); }

vec3 surface(Hit h, vec3 V, bool rough, float far) {
  vec3 T = h.tx, B = vec3(0, 1, 0), N = h.n; int s = h.s; vec2 m = h.q; float seed = float(h.layer) * 7.3 + 1.; bool silver = s == 3;
  vec3 vt = vec3(dot(V, T), dot(V, B), dot(V, N)); vec2 lean = vt.xy / max(vt.z, .25);
  float ft = (far + h.t) / uFocal, nd = min(-dot(N, V) , -.02) * -1.; vec3 dX = ft * (vec3(1, 0, 0) - V * (-N.x / nd) * -1.), dY = ft * (vec3(0, 1, 0) - V * (-N.y / nd) * -1.); vec2 gx = vec2(dot(dX, T), dX.y), gy = vec2(dot(dY, T), dY.y); if (rough) { gx *= 5.; gy *= 5.; }
  // Ground: squares of leaf, each laid a little askew, their overlaps twice as thick.
  float sq = .118; vec2 g = m / sq; vec2 id = floor(g), f = fract(g); vec2 rn = h2(id + seed) - .5; float over = max(smoothstep(.945, .985, f.x), smoothstep(.945, .985, f.y));
  vec3 n = vec3(rn * .15, 1.); float px = length(gx) + length(gy); float fine = rough ? 0. : clamp(1.3 - px * 160., 0., 1.);
  n.xy += fine * .05 * (vec2(vn(m * 210.), vn(m * 210. + 40.)) - .5); n.xy += .03 * (vec2(vn(m * 9.), vn(m * 9. + 40.)) - .5);
  vec2 gu = m / vec2(L, HD); vec4 gr = textureLod(uGround, vec3(gu, float(h.layer)), 0.); float worn = gr.w, run = m.x; vec3 leaf = leafTone(s) * (1. + .10 * (h1(id * 1.7 + seed) - .5) + .10 * over); leaf = mix(leaf, leaf * (silver ? vec3(.62, .66, .74) : vec3(.80, .62, .42)), smoothstep(.45, .85, worn) * .55);
  float metal = 1., gloss = silver ? .40 : .36; vec3 paint = vec3(0);
  float cd = gr.x; float inC = smoothstep(.003, -.003, cd) * mix(1., .16, smoothstep(-.004, -.085, cd));
  if (!rough) { vec2 e = vec2(1. / 768., 1. / 355.); vec2 dc = vec2(textureLod(uGround, vec3(gu + vec2(e.x, 0), float(h.layer)), 0.).x - cd, textureLod(uGround, vec3(gu + vec2(0, e.y), float(h.layer)), 0.).x - cd) / .00677; n.xy += clamp(dc, -1., 1.) * .20 * smoothstep(.016, 0., abs(cd + .007)); }
  // Between the clouds the leaf is dusted: flakes on a warmer ground.
  float flake = smoothstep(.80, .84, h1(floor(m * 150. + 3. * vn(m * 40.)))) * smoothstep(.25, .0, cd); vec3 between = leaf * (silver ? vec3(.38, .44, .56) : s == 1 ? vec3(.84, .72, .50) : s == 2 ? vec3(.72, .55, .40) : vec3(.86, .70, .52)); leaf = mix(mix(between, leaf * 1.08, flake * .8 * (rough ? .4 : 1.)), leaf, inC); gloss = mix(gloss + .14, gloss, inC);
  // Water: dark blue with lines of gold that keep running.
  if (!silver) {
    float edge = gr.z, w = smoothstep(.004, -.004, edge);
    if (w > 0.) { float v = gr.y * 25. + .55 * sin(run * 2. - uTime * .22) - uTime * .10, aa = clamp(px * 22., .02, .5), ln = abs(fract(v) - .5); float line = smoothstep(.12 + aa, .12 - aa * .5, ln); line = mix(line, .24, smoothstep(.3, .5, aa)); vec3 deep = mix(vec3(.012, .026, .085), vec3(.030, .090, .17), smoothstep(-.5, .0, edge) * .8 + .2 * worn); paint = mix(paint, deep, w * (1. - line)); metal = mix(metal, line, w); leaf = mix(leaf, leafTone(s) * 1.05, w * line); gloss = mix(gloss, .34, w); if (!rough) n.xy += w * line * vec2(0, (fract(v) - .5) * 1.6); }
    float lip = smoothstep(.010, .003, abs(edge)); metal = mix(metal, 1., lip); leaf = mix(leaf, leafTone(s) * 1.15, lip);
  } else { vec2 mc = m - vec2(h.layer % 3 == 1 ? 3.28 : 2.6, 1.72); float md = length(mc) - .36; float disc = h.layer % 3 == 1 ? smoothstep(.003, -.003, md) : 0.; leaf = mix(leaf, vec3(1., .86, .56) * 1.5, disc); paint += disc * vec3(.36, .28, .15); n.xy *= 1. - .8 * disc; metal = mix(metal, 1., disc); gloss = mix(gloss, .52, disc); if (!rough) n.xy += disc * smoothstep(-.03, 0., md) * normalize(mc) * .5; }
  // Raised paint: stands a little off the leaf, so it slides against it and throws a shadow.
  vec2 size = vec2(L, HD), at = m / size; float layer = float(h.layer); vec2 pq = clamp(at - lean * .022 / size, vec2(.001), vec2(.999)); vec2 tq = vec2(pq.x, 1. - pq.y);
  vec2 fl = vec2(1, -1) / size; vec4 c = textureGrad(uPaint, vec3(tq, layer), gx * fl * .8, gy * fl * .8); c.rgb /= max(c.a, .003); c.rgb = pow(clamp(c.rgb, 0., 1.), vec3(2.2)); float cov = c.a;
  vec3 toC = uCandle - h.p; vec3 lt = vec3(dot(toC, T), dot(toC, B), dot(toC, N)); vec2 thrown = lt.xy / max(lt.z, .4) * .030 + vec2(.010, .022);
  vec2 sp = clamp(at + thrown / size, vec2(.001), vec2(.999)); float shade = rough ? 0. : textureLod(uPaint, vec3(sp.x, 1. - sp.y, layer), 2.8).a; float occ = 1. - .62 * shade * (1. - cov);
  float high = 0., hl = max(0., log2(px * 330.)); if (!rough) { vec2 e = vec2(1. / 2304., 1. / 1064.) * 1.3; high = textureLod(uHigh, vec3(tq, layer), hl).r; float hx = textureLod(uHigh, vec3(tq + vec2(e.x, 0), layer), hl).r, hy = textureLod(uHigh, vec3(tq - vec2(0, e.y), layer), hl).r; n.xy = mix(n.xy, vec2(high - hx, high - hy) * 5.5, cov); }
  float grain = rough ? 1. : .90 + .2 * vn(m * 260.) * fine + .06 * (vn(m * 34.) - .5); paint = mix(paint, c.rgb * grain, cov); metal *= 1. - cov; float glossP = mix(gloss, .62, cov);
  vec3 nn = normalize(T * n.x + B * n.y + N * n.z);
  // Light: paper transoms and the open day behind the reader, two standing lamps, and the candle in the reader's hand.
  float ceilingFall = mix(.62, 1., smoothstep(-.1, 2.3, h.p.y)); float cornerFall = mix(.60, 1., smoothstep(0., .9, h.m == 2 ? min(m.x, L - m.x) + .15 : A - abs(h.p.x) + .22));
  vec3 air = airTone(s) * airGain(s) * ceilingFall * cornerFall; vec3 R = reflect(-V, nn); vec3 col = metal * leaf * env(R, s) * .70 * cornerFall * occ + paint * air * (.62 + .38 * nn.y + .25 * dot(nn, N)) * mix(occ, 1., cov);
  for (int i = 0; i < 3; i++) {
    vec3 lp = i == 2 ? uCandle : lampPos(s, i == 0 ? -1. : 1.); vec3 lc = i == 2 ? vec3(1., .72, .38) * 1.55 : vec3(1., .66, .32) * .62; vec3 d = lp - h.p; float dd = dot(d, d); d /= sqrt(dd); float nl = max(dot(nn, d), 0.); if (nl <= 0.) continue;
    vec3 hv = normalize(d + V); float nh = max(dot(nn, hv), 0.), vh = max(dot(V, hv), 0.); vec3 F0 = mix(vec3(.04), leaf, metal); vec3 F = F0 + (1. - F0) * pow(1. - vh, 5.); float a = glossP * glossP; vec3 sp2 = F * ggx(nh, max(a, .05)) * .25 / max(.32, nl);
    col += (paint * .75 + leaf * metal * .20 + sp2) * lc * nl / (dd + .35) * mix(1., occ, i == 2 ? 1. : .4);
  }
  // Frame of black lacquer, and the round pull.
  float fr = .021; float ed = min(h.edge, min(m.y, HD - m.y)); float frame = smoothstep(fr, fr - .003, ed);
  if (frame > 0.) { float rnd = clamp(ed / fr, 0., 1.); vec3 fn = normalize(N + (rnd - .5) * T * .9); float s1 = pow(max(dot(reflect(-V, fn), normalize(vec3(0., .5, -1.))), 0.), 18.); vec3 lac = vec3(.012, .008, .007) + airTone(s) * (.10 * s1 + .05 * smoothstep(.35, .5, rnd) * smoothstep(.65, .5, rnd)); float fit = smoothstep(.16, .155, min(m.y, HD - m.y)) * smoothstep(.006, .010, ed); lac = mix(lac, leafTone(0) * vec3(.82, .62, .40) * (.22 + .32 * s1) * airGain(s), fit * .9); col = mix(col, lac, frame); }
  else col *= mix(.55, 1., smoothstep(fr, fr + .035, ed));
  if (h.m == 1) { float pw = A * .5; float xx = mod(m.x, pw); float idp = floor(m.x / pw); float cx = idp == 1. ? pw - .115 : idp == 2. ? .115 : idp == 0. ? pw - .115 : .115; vec2 d = vec2(xx - cx, m.y - .98); float r = length(d); r *= 1.22; d *= 1.22; if (r < .062) { float ring = smoothstep(.062, .058, r) * smoothstep(.042, .046, r), a = atan(d.y, d.x); float petal = smoothstep(.030 + .007 * cos(5. * a), .027 + .007 * cos(5. * a), r); vec3 br = leafTone(0) * airGain(s) * vec3(.62, .46, .30) * mix(.10, .85, ring) * (.75 + .5 * d.y / .06); br = mix(br, leafTone(0) * vec3(.8, .62, .42) * airGain(s) * (.55 - .3 * d.y / .03), petal * .8); col = mix(col, br, smoothstep(.062, .059, r)); } }
  return col;
}

float kikko(vec2 p) { // hexagon lattice
  p *= vec2(1., 1.1547); vec2 r = vec2(1., 1.7320508), h = r * .5; vec2 a = mod(p, r) - h, b = mod(p - h, r) - h; vec2 g = dot(a, a) < dot(b, b) ? a : b; g = abs(g); return .5 - max(dot(g, normalize(vec2(1., 1.7320508))), g.x);
}

vec3 transom(Hit h) { // beam, pierced panel over lit paper, beam
  float y = h.p.y - HD, x = h.p.x; vec3 a = airTone(h.s) * airGain(h.s); vec3 lac = vec3(.013, .009, .008) + a * .07 * exp(-pow((y - .085) / .012, 2.));
  if (y < .13) { float fx = abs(mod(x + 1.3 * .5 + A, 1.3) - .65); float cap = smoothstep(.055, .050, length(vec2(fx, (y - .065) * 1.1))); return mix(lac, leafTone(0) * vec3(.9, .72, .5) * a * (.16 + 3.4 * max(y - .04, 0.)) * (1. - .55 * smoothstep(.012, .0, abs(length(vec2(fx, (y - .065) * 1.1)) - .030 - .006 * cos(6. * atan(y - .065, fx))) - .002)), cap); }
  if (y > .60) return lac * 1.2; float post = smoothstep(.05, .045, abs(mod(x + A, 1.3) - .65) - .60 + .05 - .0); float bay = abs(abs(mod(x + A, 1.3) - .65)); if (bay > .615) return lac * 1.3;
  float k = kikko(vec2(x, y) * 9.); float lat = smoothstep(.075, .060, k); vec3 paper = a * vec3(.80, .62, .42) * (.75 + .5 * vn(vec2(x, y) * 5.)) * mix(.55, 1.15, smoothstep(.13, .55, y)); vec3 wood = leafTone(0) * a * (.30 + .5 * smoothstep(.055, .03, k)); vec3 c = mix(paper, wood, lat); float e = min(y - .13, .60 - y); return mix(lac * 1.5, c, smoothstep(.010, .016, e)) * mix(.75, 1., smoothstep(.0, .12, e));
}

vec3 ceilingAt(Hit h) { vec2 q = h.q / .65; vec2 f = abs(fract(q) - .5); float e = max(f.x, f.y); vec3 a = airTone(h.s) * airGain(h.s); vec3 lac = vec3(.012, .009, .008) + a * .035 * smoothstep(.44, .43, e); vec2 id = floor(q); float r = length(fract(q) - .5), an = atan(fract(q).y - .5, fract(q).x - .5); float ro = smoothstep(.02, .0, abs(r - .27 - .035 * cos(8. * an + h1(id) * 6.)) - .012) + smoothstep(.02, .0, abs(r - .13 - .03 * cos(5. * an)) - .010); vec3 g = leafTone(h.s) * a * .17 * (.8 + .4 * h1(id)); g = mix(g, vec3(.10, .035, .03) * a, clamp(ro, 0., 1.) * .8); return mix(g, lac, smoothstep(.41, .42, e)); }

vec3 outside(vec3 rd) { vec2 p = vec2(rd.x, rd.y) / rd.z; return texture(uLand, vec2(p.x / 2.2 + .5, (p.y + .36) / 1.1)).rgb; }

vec4 andon(vec3 ro, vec3 rd, float tmax, out float glow) { // standing paper lamps; returns colour and distance
  vec4 best = vec4(0, 0, 0, 1e5); glow = 0.; for (int i = 0; i < 4; i++) {
    int k = uRoom + (i >> 1); vec3 c = lampPos(k, (i & 1) == 0 ? -1. : 1.); if (k > 3 || c.z < ro.z + .25) continue; vec3 b = vec3(.112, .33, .112), oc = ro - c; vec3 iv = 1. / rd, t0 = (-b - oc) * iv, t1 = (b - oc) * iv, mn = min(t0, t1), mx = max(t0, t1); float a = max(mn.x, max(mn.y, mn.z)), e = min(mx.x, min(mx.y, mx.z));
    float tc = dot(c - ro, rd); vec3 cp = ro + rd * tc - c; if (tc < tmax + .3) glow += .0085 / (dot(cp * vec3(1., .62, 1.), cp * vec3(1., .62, 1.)) + .035);
    if (a < e && a > 0. && a < tmax && a < best.w) { vec3 p = oc + rd * a; vec2 q = a == mn.x ? p.zy : a == mn.z ? p.xy : p.xz; vec2 aq = abs(q); float fr = max(smoothstep(.098, .101, aq.x), smoothstep(.308, .312, abs(p.y))); fr = max(fr, smoothstep(.0045, .003, abs(q.x)) * .8); fr = max(fr, smoothstep(.0045, .003, abs(abs(p.y) - .12)) * .8); fr = max(fr, step(p.y, -.24)); float body = exp(-pow((p.y + .02) / .23, 2.)); vec3 paper = mix(vec3(.80, .25, .06), vec3(1., .62, .27), body) * (.32 + .62 * body); best = vec4(mix(paper, vec3(.022, .013, .010), fr), a); }
  } return best;
}

vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec2 q = (gl_FragCoord.xy - uRes * .5) / uFocal; vec3 rd = normalize(vec3(q.x + uTurn.x, q.y + uTurn.y, 1.)); vec3 ro = uEye;
  vec3 mul = vec3(1), add = vec3(0), c = vec3(0); bool rough = false; float far = 0., g; Hit h = trace(ro, rd); vec4 lamp = andon(ro, rd, h.m == 0 ? 1e4 : h.t, g);
  if (h.m == 3 && lamp.w > 1e4) {
    vec3 P = h.p; float board = mod(P.x, .42), seam = smoothstep(.006, .0025, min(board, .42 - board)); vec2 wob = (vec2(vn(P.xz * vec2(7., 1.6)), vn(P.xz * vec2(7., 1.6) + 9.)) - .5) * .014 + (h1(vec2(floor(P.x / .42), 3.)) - .5) * vec2(.012, 0.); float F = .20 + .80 * pow(1. - clamp(-rd.y, 0., 1.), 4.); vec3 a = airTone(h.s) * airGain(h.s);
    add = mix(vec3(.040, .016, .010) * a * (.7 + .6 * vn(P.xz * vec2(26., 1.4))), vec3(.006), seam * .7) + vec3(1., .56, .24) * g; mul = vec3(F * .78 * (1. - seam * .7)); far = h.t; rough = true; rd = normalize(vec3(rd.x + wob.x, -rd.y, rd.z + wob.y)); ro = P + vec3(0, .002, 0); h = trace(ro, rd); lamp = andon(ro, rd, h.m == 0 ? 1e4 : h.t, g);
  }
  if (lamp.w < 1e4) c = lamp.rgb; else if (h.m == 0) c = outside(rd); else if (h.m <= 2) c = surface(h, -rd, rough, far); else if (h.m == 4) c = ceilingAt(h); else if (h.m >= 5) { if (h.m == 6) h.p.x = h.q.x; c = transom(h); }
  c = add + mul * (c + vec3(1., .56, .24) * g);
  // Words on the page without a panel of their own ask for an even ground.
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y); for (int i = 0; i < 2; i++) { vec4 w = uCalm[i]; if (w.z <= 0.) continue; vec2 d = max(abs(px - w.xy) - w.zw, 0.) / vec2(52., px.y < w.y ? 7. : 20.); float k = exp(-dot(d, d) * .5), drift = .9 + .2 * vn(px / uFocal * vec2(4., 12.) + uTime * .02); c = mix(c, uHaze, clamp(k * drift, 0., 1.) * .66); }
  vec2 v = gl_FragCoord.xy / uRes - .5; c *= 1. - .34 * dot(v, v) * 1.6; c = aces(c * 1.02); c = pow(c, vec3(1. / 2.2)); c += (h1(gl_FragCoord.xy + fract(uTime)) - .5) / 255.; o = vec4(c, 1.);
}
