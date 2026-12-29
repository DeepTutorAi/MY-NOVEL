// A painted wall: squares of gold leaf, clouds in raised gold, a stream, and the season's plants in thick paint over
// them. SKETCH leaves out what the lacquered floor cannot show.
in vec3 vAt;
in vec2 vWall;
in float vPane;
flat in int vPart;
out vec4 oColor;

uniform sampler2D uPaint;    // colour and coverage
uniform sampler2D uRise;     // height of the paint, three walls above each other
uniform sampler2D uGround;   // from ground.frag.glsl
uniform vec3 uAlong;         // direction of the wall, and away from it
uniform vec3 uFace;
uniform float uLayer;        // 0 to 11: three walls to a season
uniform int uSeason;
uniform int uOwn;            // the first of the two lamps that stand in this room
uniform float uInk;          // 0..1: the paint comes when its picture has loaded
uniform vec3 uCandle;
uniform vec4 uRings[4];      // light that runs outwards over the leaf from a place: its middle and radius
uniform float uRingLight[4];
uniform vec4 uAccent;        // colour of the story the reader looks at, and its share

vec3 airAbove(vec3 r) {
  float band = exp(-pow((r.y - 0.42) / 0.26, 2.0));
  return airTone(uSeason) * (0.30 + 0.75 * band + 0.10 * smoothstep(-0.2, 0.6, r.y));
}
float spread(float nh, float a) {
  float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0;
  return a2 / (3.14159 * d * d);
}

void main() {
  const vec3 B = vec3(0, 1, 0);
  vec3 T = uAlong, N = uFace, V = normalize(uEye - vAt);
  vec2 m = vWall, size = vec2(DEPTH, DOOR), at = m / size;
  bool silver = uSeason == 3, doors = uFace.z < -0.5;
  float seed = uLayer * 7.3 + 1.0;
  vec3 vt = vec3(dot(V, T), V.y, dot(V, N));
  float px = length(dFdx(m)) + length(dFdy(m));
#ifdef SKETCH
  float fine = 0.0;
#else
  float fine = clamp(1.3 - px * 160.0, 0.0, 1.0);
#endif

  // The leaf: squares laid a little askew, twice as thick where they overlap.
  vec2 g = m / 0.118, id = floor(g), f = fract(g), askew = h2(id + seed) - 0.5;
  float over = max(smoothstep(0.945, 0.985, f.x), smoothstep(0.945, 0.985, f.y));
  vec3 n = vec3(askew * 0.15, 1.0);
  n.xy += fine * 0.05 * (vec2(vn(m * 210.0), vn(m * 210.0 + 40.0)) - 0.5) + 0.03 * (vec2(vn(m * 9.0), vn(m * 9.0 + 40.0)) - 0.5);
  vec4 ground = texture(uGround, at);
  vec3 tone = leafTone(uSeason), leaf = tone * (1.0 + 0.10 * (h1(id * 1.7 + seed) - 0.5) + 0.10 * over);
  leaf = mix(leaf, leaf * (silver ? vec3(0.62, 0.66, 0.74) : vec3(0.80, 0.62, 0.42)), smoothstep(0.45, 0.85, ground.w) * 0.55);
  float metal = 1.0, gloss = silver ? 0.40 : 0.36;
  vec3 paint = vec3(0);

  // Clouds in raised gold; between them the leaf is only dusted over a warmer ground.
  float cloud = ground.x, inside = smoothstep(0.003, -0.003, cloud) * mix(1.0, 0.16, smoothstep(-0.004, -0.085, cloud));
#ifndef SKETCH
  vec2 texel = 1.0 / vec2(textureSize(uGround, 0));
  vec2 slope = vec2(texture(uGround, at + vec2(texel.x, 0)).x, texture(uGround, at + vec2(0, texel.y)).x) - cloud;
  n.xy += clamp(slope / 0.00677, -1.0, 1.0) * 0.20 * smoothstep(0.016, 0.0, abs(cloud + 0.007));
#endif
  float flake = smoothstep(0.80, 0.84, h1(floor(m * 150.0 + 3.0 * vn(m * 40.0)))) * smoothstep(0.25, 0.0, cloud);
  vec3 between = leaf * (silver ? vec3(0.38, 0.44, 0.56) : uSeason == 1 ? vec3(0.84, 0.72, 0.50) : uSeason == 2 ? vec3(0.72, 0.55, 0.40) : vec3(0.86, 0.70, 0.52));
  leaf = mix(mix(between, leaf * 1.08, flake * (0.32 + 0.48 * step(0.001, fine))), leaf, inside);
  gloss = mix(gloss + 0.14, gloss, inside);

  if (!silver) {
    // The stream: dark blue with lines of gold that keep running.
    float edge = ground.z, water = smoothstep(0.004, -0.004, edge);
    if (water > 0.0) {
      float v = ground.y * 25.0 + 0.55 * sin(m.x * 2.0 - uTime * 0.22) - uTime * 0.10, aa = clamp(px * 22.0, 0.02, 0.5);
      float line = mix(smoothstep(0.12 + aa, 0.12 - aa * 0.5, abs(fract(v) - 0.5)), 0.24, smoothstep(0.3, 0.5, aa));
      vec3 deep = mix(vec3(0.012, 0.026, 0.085), vec3(0.030, 0.090, 0.17), smoothstep(-0.5, 0.0, edge) * 0.8 + 0.2 * ground.w);
      paint = mix(paint, deep, water * (1.0 - line));
      metal = mix(metal, line, water);
      leaf = mix(leaf, tone * 1.05, water * line);
      gloss = mix(gloss, 0.34, water);
      n.y += water * line * (fract(v) - 0.5) * 1.6 * step(0.001, fine);
    }
    float lip = smoothstep(0.010, 0.003, abs(edge));
    metal = mix(metal, 1.0, lip);
    leaf = mix(leaf, tone * 1.15, lip);
  } else if (doors) {
    // The moon of the winter room, in thicker leaf.
    vec2 to = m - vec2(3.28, 1.72);
    float rim = length(to) - 0.36, disc = smoothstep(0.003, -0.003, rim);
    leaf = mix(leaf, vec3(1.0, 0.86, 0.56) * (1.15 + 0.35 * h1(id * 1.7 + seed)), disc);
    paint += disc * vec3(0.17, 0.13, 0.065);
    n.xy = n.xy * (1.0 - 0.8 * disc) + disc * smoothstep(-0.03, 0.0, rim) * normalize(to) * 0.5;
    gloss = mix(gloss, 0.52, disc);
  }

  // Thick paint: it stands a little off the leaf, slides against it and throws a shadow.
  vec2 up = clamp(at - vt.xy / max(vt.z, 0.25) * 0.022 / size, 0.001, 0.999);
  vec4 c = texture(uPaint, vec2(up.x, 1.0 - up.y));
  c.rgb = pow(c.rgb, vec3(2.2));
  float cover = c.a * uInk, shadow = 1.0, high = 0.0;
  vec3 toCandle = uCandle - vAt;
#ifndef SKETCH
  vec2 thrown = clamp(at + (vec2(dot(toCandle, T), toCandle.y) / max(dot(toCandle, N), 0.4) * 0.030 + vec2(0.010, 0.022)) / size, 0.001, 0.999);
  shadow = 1.0 - 0.62 * uInk * textureLod(uPaint, vec2(thrown.x, 1.0 - thrown.y), 2.6).a * (1.0 - cover);
  vec2 step1 = 1.0 / vec2(960.0, 1329.0);
  float row = mod(uLayer, 3.0), lod = max(0.0, log2(px * 137.0));
  vec2 on = vec2(up.x, (row + clamp(1.0 - up.y, 0.003, 0.997)) / 3.0);
  high = textureLod(uRise, on, lod).r;
  n.xy = mix(n.xy, (high - vec2(textureLod(uRise, on + vec2(step1.x, 0), lod).r, textureLod(uRise, on - vec2(0, step1.y), lod).r)) * 3.6, cover);
#endif
  float grain = 0.90 + 0.2 * mix(0.5, vn(m * 260.0), fine) + 0.06 * (vn(m * 34.0) - 0.5);
  paint = mix(paint, c.rgb * grain, cover);
  metal *= 1.0 - cover;
  float dull = mix(gloss, 0.62, cover);
  n = normalize(T * n.x + B * n.y + N * n.z);

  // Light: paper over the doors and the open day behind the reader, two standing lamps, the candle in the reader's hand.
  float corner = mix(0.60, 1.0, smoothstep(0.0, 0.9, doors ? HALF - abs(vAt.x) + 0.22 : min(m.x, DEPTH - m.x) + 0.15));
  vec3 air = airTone(uSeason) * mix(0.62, 1.0, smoothstep(-0.1, 2.3, vAt.y)) * corner;
  vec3 sum = metal * leaf * airAbove(reflect(-V, n)) * 0.70 * corner * shadow + paint * air * (0.62 + 0.38 * n.y + 0.25 * dot(n, N)) * mix(shadow, 1.0, cover);
  vec3 candle = mix(vec3(1.0, 0.72, 0.38), uAccent.rgb, uAccent.a * 0.35) * 1.38;
  for (int i = 0; i < 3; i++) {
    vec4 lamp = uLamps[uOwn + min(i, 1)];
    vec3 d = (i == 2 ? uCandle : lamp.xyz) - vAt;
    float dd = dot(d, d);
    d /= sqrt(dd);
    float nl = max(dot(n, d), 0.0);
    vec3 h = normalize(d + V), base = mix(vec3(0.04), leaf, metal);
    vec3 fresnel = base + (1.0 - base) * pow(1.0 - max(dot(V, h), 0.0), 5.0);
    vec3 shine = fresnel * spread(max(dot(n, h), 0.0), max(dull * dull, 0.05)) * 0.25 / max(0.32, nl);
    vec3 light = i == 2 ? candle : vec3(1.0, 0.66, 0.32) * 0.62 * lamp.w;
    sum += (paint * 0.75 + leaf * metal * 0.20 + shine) * light * nl / (dd + 0.35) * mix(1.0, shadow, i == 2 ? 1.0 : 0.4);
  }
  // Light that runs over the leaf from where it was touched.
  for (int i = 0; i < 4; i++) {
    if (uRingLight[i] <= 0.0) continue;
    float from = (distance(vAt, uRings[i].xyz) - uRings[i].w) / (0.05 + 0.10 * uRings[i].w);
    sum += leaf * (metal * 0.9 + 0.25) * uRingLight[i] * exp(-from * from) * (0.45 + 0.9 * h1(id + seed + 3.0));
  }

  // Black lacquer round every door, with gilt fittings at its ends.
  float edge = min(vPane, PANEL - vPane), rail = min(edge, min(m.y, DOOR - m.y)), soft = max(0.003, px * 0.7);
  float frame = smoothstep(0.021, 0.021 - soft, rail);
  if (frame > 0.0) {
    float bend = clamp(rail / 0.021, 0.0, 1.0);
    vec3 fn = normalize(N + (bend - 0.5) * T * 0.9);
    float glint = pow(max(dot(reflect(-V, fn), normalize(vec3(0.0, 0.5, -1.0))), 0.0), 18.0);
    vec3 lacquer = vec3(0.012, 0.008, 0.007) + airTone(uSeason) * (0.10 * glint + 0.05 * smoothstep(0.35, 0.5, bend) * smoothstep(0.65, 0.5, bend));
    float fitting = smoothstep(0.16, 0.155, min(m.y, DOOR - m.y)) * smoothstep(0.006, 0.010, edge);
    lacquer = mix(lacquer, GOLD * vec3(0.82, 0.62, 0.40) * (0.22 + 0.32 * glint) * airTone(uSeason), fitting * 0.9);
    sum = mix(sum, lacquer, frame);
  } else sum *= mix(0.55, 1.0, smoothstep(0.021, 0.056, rail));
  if (doors) {
    // The round pull, sunk into the door near its closing edge.
    float middle = vPart == 0 || vPart == 1 ? PANEL - 0.115 : 0.115;
    vec2 d = (vec2(vPane - middle, m.y - 0.98)) * 1.22;
    float r = length(d);
    if (r < 0.062) {
      float ring = smoothstep(0.062, 0.058, r) * smoothstep(0.042, 0.046, r), fold = 0.007 * cos(5.0 * atan(d.y, d.x));
      vec3 brass = GOLD * airTone(uSeason) * vec3(0.62, 0.46, 0.30) * mix(0.10, 0.85, ring) * (0.75 + 0.5 * d.y / 0.06);
      brass = mix(brass, GOLD * vec3(0.8, 0.62, 0.42) * airTone(uSeason) * (0.55 - 0.3 * d.y / 0.03), smoothstep(0.030 + fold, 0.027 + fold, r) * 0.8);
      sum = mix(sum, brass, smoothstep(0.062, 0.059, r));
    }
  }
  oColor = vec4(sum + haze(vAt), distance(vAt, uEye));
}
