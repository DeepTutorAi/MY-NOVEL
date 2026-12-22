// The state of every strand as a string: where it was plucked, how hard and which way, when, and how tight it is.
uniform sampler2D uStrings;
uniform sampler2D uLive;
uniform vec4 uPluck;    // the pointer's way over the last frame, css px
uniform vec2 uTouch;    // reach of a tap around uPluck.zw (0: the pointer only passes), strength
out vec4 oString;

float side2(vec2 a, vec2 b, vec2 p) { return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); }

void main() {
  int i = int(gl_FragCoord.x);
  vec4 now = texelFetch(uStrings, ivec2(i, 0), 0);
  oString = now;
  if (uView.w - now.z < 0.14) return;
  vec2 from = uPluck.xy, to = uPluck.zw, a = texelFetch(uLive, ivec2(0, i), 0).xy;
  float best = 1e6, place = 0.0, hand = 1.0;
  // A length the compiler does not know keeps it from unrolling the loop, which takes it half a second.
  int last = textureSize(uLive, 0).x;
  for (int k = 2; k < last; k += 2) {
    vec4 live = texelFetch(uLive, ivec2(k, i), 0);
    vec2 b = live.xy;
    if (lightOf(live.w) > 0.02) {
      if (uTouch.x > 0.0) {
        float d = distance(mix(a, b, 0.5), to);
        if (d < best) { best = d; place = float(k) - 1.0; hand = side2(a, b, to) > 0.0 ? 1.0 : -1.0; }
      } else {
        // The pointer plucks a string by crossing it.
        float s0 = side2(a, b, from), s1 = side2(a, b, to);
        if (s0 * s1 < 0.0 && side2(from, to, a) * side2(from, to, b) < 0.0) { best = 0.0; place = float(k) - 1.0; hand = s1 > 0.0 ? 1.0 : -1.0; }
      }
    }
    a = b;
  }
  if (best > uTouch.x) return;
  float u = clamp(place / (POINTS - 1.0), 0.04, 0.96);
  float force = uTouch.y * (uTouch.x > 0.0 ? 1.0 - best / uTouch.x : 1.0);
  // Near its source a strand is tight: it swings less and faster than far below.
  oString = vec4(u, hand * force * mix(0.45, 1.0, smoothstep(0.05, 0.6, u)), uView.w, mix(1.7, 0.85, u) * (0.92 + 0.16 * h1(float(i) + 90.0)));
}
