// The night behind the silk: the Milky Way, weather, the pool under the start panel and the water behind the footer.
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uSky;
uniform vec4 uNight;    // how many stars show, haze, veil, far lightning
uniform vec3 uTint;     // colour the hour gives the horizon
uniform vec4 uMoon;     // the crescent in the gutter: middle, radius, how much of it there is
uniform vec4 uRings[8]; // middle in css px, age in s, strength
uniform vec4 uFalls[3]; // falling stars: head and tail, css px
uniform vec3 uFallLight; // light of each

vec3 heaven(vec2 p) {
  float w = uView.x * 1.08;
  vec2 at = vec2((p.x + uView.x * 0.04) / w, (p.y + uPage.x / max(1.0, uPage.y) * uView.y * 0.50) / (w * 1700.0 / 2400.0));
  vec3 s = textureLod(uSky, at, 0.0).rgb;
  s = s * s * 0.31;
  vec3 base = vec3(0.0009, 0.0014, 0.0036);
  s = mix(base * 1.6, s, mix(1.0, 0.35, uNight.y) * mix(0.55, 1.0, uNight.x));
  float drift = noise(p * vec2(0.0035, 0.007) + vec2(uView.w * 0.012, 0.0)) * noise(p * vec2(0.009, 0.016) - vec2(uView.w * 0.008, 3.0));
  s += uNight.y * vec3(0.0052, 0.0060, 0.0085) * (0.35 + 1.3 * drift);
  // A thin veil lets the light through and takes its edge.
  s = mix(s, s * 0.45 + vec3(0.0045, 0.0050, 0.0075) * drift * 2.2, uNight.z * smoothstep(0.12, 0.42, drift));
  s += uNight.w * vec3(0.010, 0.012, 0.026) * exp(-sq((p.x / uView.x - 0.72) * 2.2)) * smoothstep(-200.0, uView.y, p.y) * (0.4 + drift * 2.0);
  return s;
}

/** Rings running over water seen from low above it: x is their light, y how far they bend a mirror image. */
vec2 rings(vec2 p, float flat_) {
  vec2 sum = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 r = uRings[i];
    if (r.w <= 0.0) continue;
    float d = length((p - r.xy) * vec2(1.0, 1.0 / flat_));
    float front = 26.0 + r.z * 150.0, wave = 0.0;
    for (float n = 0.0; n < 3.0; n += 1.0) wave += exp(-sq((d - front + n * (20.0 + 9.0 * r.z)) / (2.2 + 2.0 * r.z))) * (1.0 - 0.3 * n);
    wave *= r.w * exp(-r.z * 1.25) * step(8.0, d);
    sum += vec2(wave, wave * 9.0);
  }
  return sum;
}

float streak(vec2 p, vec4 s) {
  vec2 d = s.zw - s.xy;
  float len = max(length(d), 1.0);
  d /= len;
  float along = dot(p - s.xy, d), off = abs(dot(p - s.xy, vec2(-d.y, d.x)));
  if (along < -14.0 || along > len || off > 30.0) return 0.0;
  float tail = 1.0 - clamp(along / len, 0.0, 1.0);
  return exp(-sq(off / (0.55 + 0.5 * tail))) * tail * tail * step(0.0, along) + 1.6 * exp(-dot(p - s.xy, p - s.xy) / 5.0);
}

void main() {
  vec2 p = inWindow(vUv);
  vec3 c = heaven(p);
  float time = uView.w;
  vec3 gold = vec3(0.030, 0.017, 0.006);

  // The crescent's halo.
  if (uMoon.w > 0.0) {
    float d = length(p - uMoon.xy) / uMoon.z;
    c += uMoon.w * (vec3(0.030, 0.020, 0.0115) * exp(-pow(max(0.0, d - 0.55) * 1.15, 1.5)) + vec3(0.0045, 0.0040, 0.0042) * smoothstep(1.02, 0.9, d));
  }

  // The pool: still water from a far shore lost in light to the dark under the shelf's heading.
  float still = uForm.x < 0.5 ? 1.0 : uForm.x < 1.5 ? 1.0 - smoothstep(0.25, 0.85, uForm.z) : 0.0;
  float bank = uPage.z - 46.0, wet = p.y - bank, below = p.y - uPage.w;
  bool pond = still > 0.0 && wet > 0.0 && wet < 190.0, bay = below >= 0.0;
  // Both waters mirror the same night, each with its own ripples.
  vec2 ring = vec2(0.0), rip = vec2(0.0);
  vec3 m = vec3(0.0);
  float d = max(0.0, below) / (uView.y - uPage.w + 1.0);
  if (pond || bay) {
    ring = rings(p, bay ? 0.24 : 0.16);
    vec2 q;
    if (bay) {
      float swell = 1.0 + 9.0 * d;
      rip = vec2(noise(vec2(p.x * 0.010 / (0.25 + d), below * 0.8 / (0.2 + d) + time * 0.4)), noise(vec2(p.x * 0.02 / (0.25 + d) + 40.0, below * 1.6 / (0.2 + d) - time * 0.3))) - 0.5;
      q = vec2(p.x + rip.x * swell * 2.0, uPage.w - below * 1.35 + rip.y * swell * 3.0);
    } else {
      float n = noise(vec2(p.x * 0.012, p.y * 0.16 + time * 0.05)) - 0.5;
      q = vec2(p.x + n * 6.0, bank - wet * 1.6 + n * 10.0);
    }
    m = heaven(q + ring.y);
  }
  if (still > 0.0 && wet > -70.0 && wet < 190.0) {
    float wide = exp(-pow(abs(p.x - uView.x * 0.5) / (uView.x * 0.55), 4.0)) * still;
    float glow = exp(-abs(wet) / (wet < 0.0 ? 15.0 : 7.0)) * exp(-sq((p.x - uView.x * 0.5) / (uView.x * 0.30)));
    c += wide * glow * (vec3(0.026, 0.0165, 0.0085) + vec3(0.004, 0.007, 0.012));
    if (wet > 0.0) {
      float pool = smoothstep(0.0, 1.5, wet) * exp(-pow(wet / 128.0, 3.0)) * wide;
      float glint = pow(noise(vec2(p.x * 0.010 + time * 0.02, p.y * 0.42 + time * 0.12)), 5.0) * noise(vec2(p.x * 0.045, p.y * 0.9));
      vec3 water = m * 1.3 + vec3(0.0011, 0.0026, 0.0060) + glint * (gold * exp(-sq((p.x - uView.x * 0.5) / 260.0)) + vec3(0.0035, 0.0060, 0.0120)) + ring.x * gold * 3.0;
      c = mix(c, water, pool);
    }
  }

  // The shore of the last strip.
  if (below > -170.0) {
    float near = smoothstep(-170.0, -60.0, below), high = max(0.0, -below);
    vec3 glow = near * (uTint * exp(-high / 34.0) + vec3(0.004, 0.005, 0.010) * exp(-high / 90.0));
    if (below < 0.0) {
      c += glow;
      for (int m = 0; m < 3; m++) {
        float f = float(m);
        float hill = (26.0 - 7.0 * f) * (0.35 + 0.65 * noise(vec2(p.x * (0.0042 + 0.002 * f) + f * 31.0, 1.0))) + 7.0 * noise(vec2(p.x * 0.021 + f * 9.0, 4.0)) + 2.2 * noise(vec2(p.x * 0.09, 7.0 + f));
        c = mix(c, mix(vec3(0.0105, 0.0098, 0.0165), vec3(0.0040, 0.0046, 0.0092), f * 0.5) + glow * (0.42 - 0.12 * f), smoothstep(-0.6, 0.6, below + hill));
      }
    } else {
      c = m * mix(1.05, 0.62, d) + uTint * exp(-below / 26.0) * (0.7 + 0.6 * rip.x) + vec3(0.0010, 0.0018, 0.0042) + ring.x * gold * 3.2;
    }
  }
  for (int i = 0; i < 3; i++) if (uFallLight[i] > 0.0) c += streak(p, uFalls[i]) * uFallLight[i] * (i == 2 ? vec3(0.72, 0.84, 1.0) : vec3(1.0, 0.86, 0.66)) * (1.0 - step(0.0, below));
  oColor = vec4(c, 1.0);
}
