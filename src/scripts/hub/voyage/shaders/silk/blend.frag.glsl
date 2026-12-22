// Where every point of every strand is now: between two forms, breathing, and answering the reader.
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uHome;     // scroll positions the two forms belong to
uniform vec4 uTurn;     // how far strands are pulled back along themselves, out of the old form and into the new; swim; order of the locks
uniform vec4 uLoose;    // stray ends: old form left and right, new form left and right
uniform vec4 uWoven;    // share of each cloth that is woven, height of the whole cloth in px, how much of it hangs at rest
uniform vec4 uTwist;    // turn of the silk in each gutter, taut 0..1 on each side
uniform vec4 uKoi;      // where the fish is drawn to, px; shuttle's way across, px; spare
uniform vec4 uGather;   // a point all strands run to, how far they are, the way it flies (radians)
out vec4 oPoint;

const float WEFT = 10.0;
const float WEFTS = 17.0;
const float BEND = 0.3;
const float FISH = 0.46;

vec3 flow(vec3 p) {
  return vec3(
    sin(p.y * 1.3 + p.z + 0.7) + 0.6 * sin(p.y * 2.7 - p.z * 1.7 + 2.1),
    sin(p.x * 1.1 + p.z * 1.4 + 1.9) + 0.5 * sin(p.x * 2.3 + p.z * 0.6 + 4.0),
    sin(p.x * 1.7 + p.y * 0.9 + 3.1) + 0.5 * sin(p.y * 2.1 + p.x * 0.8));
}
float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
/** 0 in the free strips beside the cards, 1 between them. */
float inside(float x) {
  return smoothstep(uAisle.x * 0.1, uAisle.x + 70.0, x) * (1.0 - smoothstep(uAisle.y - 70.0, uView.x - uAisle.x * 0.1, x));
}
/** Share of the page's own speed at which a point of a form scrolls. */
float rate(float form, vec4 p, float lock) {
  if (form < 0.5) return lock >= 28.0 ? 1.0 : 0.2;
  if (form < 1.5) return smoothstep(0.0, uView.y * 0.42, p.y);
  if (form > 3.5 && form < 4.5) return mix(0.35, 1.0, inside(p.x));
  if (form > 5.5) return smoothstep(0.0, uView.y * 0.42, p.y);
  return 0.12;
}
vec4 along(sampler2D form, float t, int strand, out float tone) {
  float x = clamp(t, 0.0, 1.0) * (POINTS - 1.0);
  int k = int(x);
  vec4 a = texelFetch(form, ivec2(k, strand), 0), b = texelFetch(form, ivec2(min(k + 1, int(POINTS) - 1), strand), 0);
  float f = x - float(k);
  tone = mix(toneOf(a.w), toneOf(b.w), f);
  return vec4(mix(a.xyz, b.xyz, f), mix(lightOf(a.w), lightOf(b.w), f));
}

void main() {
  float t = floor(gl_FragCoord.x) / (POINTS - 1.0), i = floor(gl_FragCoord.y);
  float side = step(STRANDS * 0.5, i), lk = floor(i / LOCK), lock = mod(lk, 32.0), j = mod(i, LOCK);
  float T = uForm.z, time = uView.w;
  float r = h1(i), rl = h2(lk, 3.0);
  float order = mix(rl, lock / 32.0, uTurn.w);

  // Some forms are left and entered by pulling every strand along its own way.
  float out_ = smoothstep(0.0, 0.8, T * 1.3 - order * 0.3), in_ = smoothstep(0.32, 1.0, T * 1.3 - order * 0.3);
  float ta = t * (1.0 - uTurn.x * out_), tb = t * (1.0 - uTurn.y * (1.0 - in_));
  float woven = side < 0.5 ? uWoven.x : uWoven.y;
  bool weft = lock >= WEFT && lock < WEFT + WEFTS;
  float row = ((lock - WEFT) * LOCK + j) / (WEFTS * LOCK);
  float cloth = 0.0;
  // Strands without a row yet end on their way to the cloth, each at its own length and thinning out.
  float stop = BEND * mix(0.58, 1.0, h1(i + 330.0)), thinA = 1.0, thinB = 1.0;
  if (uForm.x == 4.0) {
    float done = woven * (1.0 - out_);
    cloth = done;
    float on = smoothstep(row - 0.03, row + 0.05, done);
    if (weft) { ta = t * mix(stop * mix(1.0, 0.8, out_), 1.0, on); thinA = mix(1.0 - smoothstep(0.35, 1.0, t), 1.0, on); }
  }
  if (uForm.y == 4.0) {
    float done = woven * smoothstep(0.42, 1.0, T);
    cloth = mix(cloth, done, step(uForm.x, 3.5));
    float on = smoothstep(row - 0.03, row + 0.05, done);
    if (weft) { tb = t * mix(stop, 1.0, on); thinB = mix(1.0 - smoothstep(0.35, 1.0, t), 1.0, on); }
  }
  float toneA, toneB;
  vec4 a = along(uA, ta, int(i), toneA), b = along(uB, tb, int(i), toneB);
  a.w *= thinA;
  b.w *= thinB;

  // The fish swims: a wave runs through it from the mouth, widest at the tail.
  if (side < 0.5 && uForm.y > 5.5) {
    float f = smoothstep(FISH - 0.16, FISH, t), s = clamp((t - FISH) / (1.0 - FISH), 0.0, 1.0);
    b.y += f * mix(6.5, 1.6, s) * sin(s * 4.6 + time * 1.7 + 1.2) + 2.0 * smoothstep(0.24, 0.4, t) * (1.0 - f) * sin(t * 30.0 + time * 1.1);
    b.xy += uKoi.xy * smoothstep(FISH - 0.2, FISH + 0.1, t);
  }
  // The thread under the fell and the shuttle go with the weaving.
  if (lock > 30.5) {
    float down = (cloth - uWoven.w) * uWoven.z * smoothstep(0.12, 0.25, t);
    float shuttle = side < 0.5 ? uKoi.z * smoothstep(0.7, 0.78, t) : 0.0;
    if (uForm.x == 4.0) { a.y += down; a.x += shuttle; }
    if (uForm.y == 4.0) { b.y += down; b.x += shuttle; }
  }
  a.y -= (uPage.x - uHome.x) * rate(uForm.x, a, lock);
  b.y -= (uPage.x - uHome.y) * rate(uForm.y, b, lock);

  float q = ease(T * 1.78 - (order * 0.38 + t * 0.34 + r * 0.06));
  float env = 4.0 * q * (1.0 - q);
  vec3 way = b.xyz - a.xyz;
  float far = length(way.xy);
  vec3 p = mix(a.xyz, b.xyz, q);
  // No straight slides: strands swing out on an arc and swim in one shared current on each side.
  float hand = mix(rl > 0.5 ? 1.0 : -1.0, side < 0.5 ? 1.0 : -1.0, uTurn.w);
  p.xy += vec2(-way.y, way.x) * env * 0.16 * hand * (0.5 + order) * uTurn.z;
  p.z += env * min(far, 500.0) * 0.35 * (h2(lk, 5.0) - 0.4);
  p += flow(vec3(p.xy * 0.0062, time * 0.05 + side * 3.0 + lk * 0.035 * (1.0 - uTurn.w))) * env * vec3(34.0, 26.0, 60.0) * uTurn.z * (0.35 + 0.65 * smoothstep(20.0, 260.0, far));

  float taut = side < 0.5 ? uTwist.z : uTwist.w;
  // Breath, and the ends that a story not read yet has not drawn in.
  p += flow(vec3(p.xy * 0.009, time * 0.16 + side * 2.0)) * vec3(2.6, 1.6, 6.0) * (0.25 + 0.75 * t) * (1.0 - 0.8 * taut);
  vec2 loose = mix(uLoose.xy, uLoose.zw, q);
  float stray = (side < 0.5 ? loose.x : loose.y) * (1.0 - taut) * step(r, 0.16) * smoothstep(0.45, 1.0, t);
  p += flow(vec3(p.xy * 0.02 + r * 9.0, time * 0.22 + r * 40.0)) * vec3(12.0, 10.0, 10.0) * stray;

  // The silk turns about the middle of its gutter.
  float axis = side < 0.5 ? uAisle.z * 0.5 : uView.x - uAisle.z * 0.5;
  float turn = (side < 0.5 ? uTwist.x : uTwist.y) * (1.0 - inside(p.x)) * (0.6 + 0.4 * sin(p.y * 0.011 + side));
  float c = cos(turn), s = sin(turn);
  p.xz = vec2(axis + (p.x - axis) * c + (p.z + 40.0) * s, (p.z + 40.0) * c - (p.x - axis) * s - 40.0);

  float k = smoothstep(0.15, 0.85, q);
  float light = mix(a.w, b.w, k) * (1.0 - 0.25 * env) * (1.0 - 0.4 * stray), tone = mix(toneA, toneB, k);
  if (uGather.z > 0.0) {
    float g = ease(uGather.z * 1.75 - (rl * 0.45 + (1.0 - t) * 0.3));
    // Head first: every strand trails behind it, some far, most of them short.
    vec2 ahead = vec2(cos(uGather.w), sin(uGather.w));
    float trail = 30.0 + 250.0 * pow(h1(i + 500.0), 2.5), off = (h1(i + 700.0) - 0.5) * (3.0 + 26.0 * t);
    p = mix(p, vec3(uGather.xy - ahead * trail * t + vec2(-ahead.y, ahead.x) * off, 0.0), g);
    light = mix(light, (0.07 + 0.9 * pow(h1(i + 800.0), 14.0)) * (1.0 - 0.85 * t), g);
    tone = mix(tone, 0.8, g);
  }
  oPoint = vec4(p, packed(light, tone));
}
