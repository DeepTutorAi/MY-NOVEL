uniform sampler2D uBody;    // the whale's strands in its own measure: along from the nose, to its right, up, light + 8 x kind
uniform vec4 uSpine[16];    // joints: from the middle of the window, up from the water, towards the reader; roll
uniform vec4 uWhale;        // length in px, light, beat of the tail, beat of the fins
uniform vec2 uDraw;         // draw every nth strand, every nth point
out vec4 vColor;
out vec3 vAcross;
out vec2 vWeave;
const float ROWS = 704.0;
const int LAST = 63;
const vec3 EYE = vec3(0.0, 0.34, 0.94);

/** The place on the spine at `s`, and the whale's right and up there. The same joints are read in silk-whale.ts. */
vec3 spineAt(float s, out vec3 right, out vec3 up) {
  float f = clamp(s / 1.08, 0.0, 1.0) * 15.0;
  int i = min(int(f), 14);
  f -= float(i);
  vec4 b = uSpine[i], c = uSpine[i + 1];
  vec3 before = uSpine[max(i - 1, 0)].xyz, after = uSpine[min(i + 2, 15)].xyz;
  vec3 m0 = (c.xyz - before) * 0.5, m1 = (after - b.xyz) * 0.5;
  float f2 = f * f, f3 = f2 * f;
  vec3 ahead = -normalize((6.0 * f2 - 6.0 * f) * (b.xyz - c.xyz) + (3.0 * f2 - 4.0 * f + 1.0) * m0 + (3.0 * f2 - 2.0 * f) * m1);
  vec3 flat_ = normalize(cross(ahead, vec3(0.0, 1.0, 0.0))), rise = cross(flat_, ahead);
  float roll = mix(b.w, c.w, f), co = cos(roll), si = sin(roll);
  right = flat_ * co + rise * si;
  up = rise * co - flat_ * si;
  return (2.0 * f3 - 3.0 * f2 + 1.0) * b.xyz + (f3 - 2.0 * f2 + f) * m0 + (3.0 * f2 - 2.0 * f3) * c.xyz + (f3 - f2) * m1;
}

struct Spot { vec2 at; float over; vec3 world; vec3 normal; vec3 right; float light; float kind; float hand; };
Spot spot(int k, int i) {
  vec4 q = texelFetch(uBody, ivec2(clamp(k, 0, LAST), i), 0);
  Spot o;
  o.kind = floor(q.w / 8.0);
  o.light = mod(q.w, 8.0);
  o.hand = q.y < 0.0 ? -1.0 : 1.0;
  if (o.kind == 1.0) {
    // The long fins beat like slow wings, their tips a little late.
    float reach = abs(q.y), flap = -0.42 + 0.34 * sin(uWhale.w + o.hand * 0.4 - reach * 5.0);
    q.yz = vec2(o.hand * (0.07 + reach * cos(flap)), q.z - 0.055 + reach * sin(flap));
  }
  if (o.kind == 2.0) q.z += abs(q.y) * 0.35 * sin(uWhale.z - 4.4);
  vec3 up, p = spineAt(q.x, o.right, up), off = (o.right * q.y + up * q.z) * uWhale.x;
  o.normal = o.kind == 1.0 || o.kind == 2.0 ? up : normalize(off + 1e-4);
  o.world = p + off;
  o.over = off.y / uWhale.x;
  float near = 1.0 + o.world.z / 1400.0;
  // The eye stands a little higher over the body than over the water, so its back and flukes are seen.
  o.at = vec2(uView.x * 0.5 + o.world.x * near, uPage.z + (p.z * 0.13 - p.y * 0.97 + off.z * 0.34 - off.y * 0.94) * near);
  return o;
}

void main() {
  int stride = int(uDraw.x), skip = int(uDraw.y);
  int i = gl_InstanceID * stride, k = min((gl_VertexID >> 1) * skip, LAST);
  float edge = float(gl_VertexID & 1) * 2.0 - 1.0, id = float(i) + 9000.0;
  Spot o = spot(k, i);
  Spot a = spot(k - skip, i), b = spot(k + skip, i);
  vec2 p = o.at, d = b.at - a.at;
  d /= max(length(d), 1e-3);

  float facing = dot(o.normal, EYE), light = o.light;
  bool skin = o.kind == 0.0 || o.kind == 3.0;
  // The far side of the body is only guessed through the near one.
  float front = skin ? smoothstep(-0.1, 0.3, facing) : o.kind == 1.0 ? step(-0.1, dot(o.right, EYE) * o.hand) : 1.0;
  light *= mix(skin ? 0.06 : 0.3, 1.0, front);
  // Light comes from the spiral and from the sky; under water almost only from above.
  float down = max(0.0, -o.world.y), wet = 1.0 - exp(-down / 60.0), under = smoothstep(0.0, 24.0, down);
  vec3 lamp = normalize(normalize(vec3(0.0, 60.0, 0.0) - o.world) * mix(0.8, 0.22, under) + vec3(0.0, 0.9, mix(0.35, 0.1, under)));
  float lit = max(0.0, dot(o.normal, lamp));
  light *= o.kind == 3.0 ? 0.5 + 0.7 * lit : skin ? mix(0.16, 0.10, under) + 1.05 * pow(lit, mix(1.6, 2.6, under)) + 0.4 * pow(1.0 - max(0.0, facing), 3.0) : 0.35 + 0.6 * lit;
  // It grows softer and fainter the deeper it is: the back catches the light, belly and flukes sink into the blue.
  float sunk = mix(1.0, 0.22 + 0.9 * smoothstep(-0.10, 0.075, o.over), under) * (o.kind == 2.0 ? 1.0 - 0.45 * under : 1.0);
  light *= (o.world.y > 0.0 ? 1.1 : exp(-down / 78.0)) * mix(sunk, max(sunk, 0.62), o.kind == 3.0 ? 1.0 : 0.0);
  p.x += (noise(vec2(p.y * 0.05 - uView.w * 0.5, p.x * 0.011)) - 0.5) * min(5.0, down * 0.05);
  // It never passes behind the heading of the shelf.
  light *= uWhale.y * (1.0 - smoothstep(80.0, 104.0, p.y - uPage.z));

  float hair = h1(id + 7.0);
  float width = max(0.30 + 0.20 * pow(hair, 6.0) + down * 0.0042, 0.56 / uView.z);
  light *= (0.22 + 1.9 * pow(hair, 5.0)) * (0.30 / width) * sqrt(uDraw.x);
  vec3 color = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.73, 0.43), clamp(0.2 + lit + 0.4 * hair, 0.0, 1.0));
  // Water takes the warmth out of the light, not the light itself.
  color = mix(color, mix(vec3(0.42, 0.56, 0.78), vec3(0.78, 0.71, 0.60), smoothstep(-0.05, 0.06, o.over)), wet * 0.5);
  vColor = vec4(color, light * 0.34);
  vAcross = vec3(edge * 2.4, front * smoothstep(0.0, 0.25, o.light) * 0.30 / width * mix(0.20, 0.09, under) * uWhale.y * exp(-down / 90.0), 0.0);
  vWeave = vec2(0.0);
  gl_Position = onScreen(p + vec2(-d.y, d.x) * edge * width * 2.4 * step(3e-4, vColor.a));
}
