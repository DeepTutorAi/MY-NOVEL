// A strand as a thin band that faces the reader.
uniform sampler2D uLive;
uniform sampler2D uStrings;
uniform sampler2D uTraitsA;
uniform sampler2D uTraitsB;
uniform vec4 uDraw;     // every how manyth strand and point is drawn, 1 for the mirror image in the water, how strongly the water mirrors
uniform vec4 uShine;    // light of the left and right side, wave running up the strands: place and height in px
out vec4 vColor;
out vec3 vAcross;       // across the band, how much it hides, weave
out vec2 vWeave;        // along and across the weave

vec3 pointOf(int k, int i) { return texelFetch(uLive, ivec2(clamp(k, 0, int(POINTS) - 1), i), 0).xyz; }

void main() {
  int stride = int(uDraw.x), skip = int(uDraw.y);
  int i = int(STRANDS) - 1 - gl_InstanceID * stride, k = min((gl_VertexID >> 1) * skip, int(POINTS) - 1);
  float edge = float(gl_VertexID & 1) * 2.0 - 1.0, id = float(i), time = uView.w;
  vec4 live = texelFetch(uLive, ivec2(k, i), 0);
  vec3 p = live.xyz, a = pointOf(k - skip, i), b = pointOf(k + skip, i);
  float light = lightOf(live.w), tone = toneOf(live.w), side = step(STRANDS * 0.5, id);
  bool mirror = uDraw.z > 0.5;
  if (mirror) {
    float level = uForm.x > 4.5 ? uPage.w : uPage.z, up = level - p.y;
    light *= smoothstep(2.0, 26.0, up) * 0.48 * uDraw.w * exp(-max(0.0, up) / 120.0);
    vec3 turned = vec3((noise(vec2(up * 0.022 - time * 0.4, p.x * 0.004)) - 0.5) * (2.0 + up * 0.10), 2.0 * level, 0.0);
    vec3 m = vec3(1.0, -1.0, 1.0);
    p = p * m + turned; a = a * m + turned; b = b * m + turned;
  }
  vec2 d = b.xy - a.xy;
  float len = max(length(d), 1e-3);
  d /= len;
  vec2 normal = vec2(-d.y, d.x);

  // A string swings in standing waves: every overtone keeps its own time and dies away sooner than the one below.
  float u = float(k) / (POINTS - 1.0), swing = 0.0, bead = 0.0;
  vec4 pluck = texelFetch(uStrings, ivec2(i, 0), 0);
  float age = time - pluck.z;
  if (age < 4.0) {
    for (float n = 1.0; n < 5.0; n += 1.0) swing += sin(n * 3.14159 * u) * sin(n * 3.14159 * pluck.x) / n * cos(6.28318 * 3.1 * pluck.w * n * age) * exp(-age * (0.7 + 0.6 * n));
    swing *= pluck.y * (1.0 - smoothstep(3.0, 4.0, age));
    float run = pluck.x + 0.30 * age;
    if (h1(id + 611.0) < 0.03) bead = abs(pluck.y) * 0.10 * exp(-sq((u - run) / 0.006)) * (1.0 - smoothstep(0.94, 1.0, run));
  }
  swing += uShine.w * exp(-sq((u - uShine.z) / 0.05)) * (0.6 + 0.4 * h1(id + 40.0));
  p.xy += normal * swing * (mirror ? -1.0 : 1.0);

  // Silk: light runs along a strand where it lies across the half angle between the lamp and the eye.
  vec3 T = normalize(b - a + 1e-5);
  vec3 toLamp = normalize(vec3(uView.x * 0.5, -uView.y * 0.55, 620.0) - p);
  float th = dot(T, normalize(toLamp + vec3(0.0, 0.0, 1.0))), tl = dot(T, toLamp);
  float gloss = pow(max(0.0, 1.0 - th * th), 26.0), body = sqrt(max(0.0, 1.0 - tl * tl));
  float hair = h1(id + 7.0), one = 0.16 + 3.4 * pow(hair, 11.0) + 0.55 * pow(h1(id + 3.0), 4.0);
  vec4 traits = mix(texelFetch(uTraitsA, ivec2(i, 0), 0), texelFetch(uTraitsB, ivec2(i, 0), 0), smoothstep(0.1, 0.9, uForm.z));
  // Out of focus a strand is wider and fainter; thinner than a pixel it only grows fainter.
  float blur = max(0.0, abs(p.z - 10.0) - 45.0) * 0.0075 + (mirror ? 1.1 : 0.0);
  float width = max(0.30 + 0.22 * pow(hair, 6.0) + blur, 0.56 / uView.z);
  light *= mix(one, 0.55 + 0.6 * one, traits.z) * mix(0.42 * body + 1.05 * gloss, 0.62 + 0.35 * gloss, traits.y) * (0.30 / width);
  light *= (side < 0.5 ? uShine.x : uShine.y) * sqrt(uDraw.x) * (1.0 + 0.7 * abs(swing) * 0.1);
  light += bead * (mirror ? 0.2 : 1.0);

  float w = h1(id + 11.0);
  vec3 deep = w < 0.8 ? vec3(1.0, 0.34, 0.07) : vec3(1.0, 0.30, 0.15);
  vec3 color = mix(mix(deep, vec3(1.0, 0.52, 0.155), 0.35 + 0.65 * w), vec3(1.0, 0.69, 0.37), gloss * 0.75 + 0.2 * pow(hair, 6.0));
  color = tone > 0.0 ? mix(color, vec3(1.25, 0.7625, 0.42), tone * 0.85) : mix(color, vec3(1.0, 0.27, 0.038), -tone * 0.9);
  vec3 cool = traits.x < 0.0 ? mix(vec3(0.42, 0.15, 1.0), vec3(0.78, 0.60, 1.0), gloss * 0.7) : mix(vec3(0.10, 0.48, 1.0), vec3(0.62, 0.88, 1.0), gloss * 0.7);
  color = mix(color, cool, abs(traits.x));
  color = mix(color, vec3(1.0, 0.76, 0.46), min(1.0, bead * 2.0));

  float lock = mod(floor(id / LOCK), 32.0), row = lock * LOCK + mod(id, LOCK);
  float drawn = len < 0.02 ? 0.0 : 1.0;
  vColor = vec4(color, light * drawn * 0.155);
  vAcross = vec3(edge * 2.4, mirror ? 0.0 : traits.z * smoothstep(-6.0, 6.0, p.z) * step(0.035, light) * drawn * 0.30 / width * 0.38, traits.w);
  vWeave = vec2(u, row);
  // Where a strand has no light it has no width either, so it costs nothing.
  gl_Position = onScreen(p.xy + normal * edge * width * 2.4 * step(3e-4, vColor.a));
}
