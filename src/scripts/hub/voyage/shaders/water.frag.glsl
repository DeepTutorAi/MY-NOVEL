in vec3 vAt;
out vec4 oColor;
uniform sampler2D uMirror;
uniform sampler2D uNoise;
uniform sampler2D uRipple;
uniform sampler2D uAir;
uniform vec2 uScreen;
uniform mat4 uMirrorView;
uniform vec4 uPond;       // centre x and z of the live ripples, size, strength
uniform float uRipples;   // 0 while the ripple field rests

// Broken light: facets that happen to stand right, denser where `share` is high.
float glints(vec2 p, float share) {
  float a = texture(uNoise, p * vec2(0.42, 0.55) + uTime * vec2(0.013, 0.021), -0.9).b;
  float b = texture(uNoise, p * vec2(1.13, 0.94) - uTime * vec2(0.024, 0.017), -0.9).a;
  float n = (a - 0.5) * 2.1 + (b - 0.5) * 1.7;
  return smoothstep(0.62 - 0.62 * share, 0.86 - 0.60 * share, n) * share;
}

vec3 mirrored(vec3 dir, float lod) {
  // A direction of the reflected ray, seen through the mirrored view.
  vec4 clip = uMirrorView * vec4(dir, 0.0);
  vec2 uv = clip.xy / max(clip.w, 1e-3) * 0.5 + 0.5;
  return textureLod(uMirror, clamp(uv, 0.002, 0.998), lod).rgb;
}

void main() {
  vec3 v = vAt - uEye;
  float dist = length(v);
  vec3 dir = v / dist;
  vec2 p = vAt.xz;

  vec2 slope = (texture(uNoise, p * 0.071 + uTime * vec2(0.004, 0.0088)).ba - 0.5) * 0.9;
  slope += (texture(uNoise, vec2(p.y, -p.x) * 0.193 + uTime * vec2(-0.0125, 0.0092)).ba - 0.5) * 0.75;
  vec2 fine = texture(uNoise, p * 0.61 + uTime * vec2(0.021, -0.031)).ba - 0.5;
  slope += fine * 0.55;
  // Calm patches and ruffled ones, the way a light air walks over a canal.
  float ruffle = smoothstep(0.30, 0.68, texture(uNoise, p * vec2(0.017, 0.008) + uTime * 0.0011).r);
  slope *= uChop * mix(0.22, 0.95, ruffle);

  if (uRipples > 0.0) {
    vec2 rel = (p - uPond.xy) / uPond.z;
    float inside = 1.0 - smoothstep(0.40, 0.5, max(abs(rel.x), abs(rel.y)));
    // Steep fronts are eased, so a ring bends the picture in the water instead of hiding it.
    vec2 front = texture(uRipple, p / uPond.z).ba;
    if (inside > 0.0) slope += front / (1.0 + 5.0 * length(front)) * inside * uPond.w;
  }

  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  float facing = max(dot(-dir, n), 0.0);
  float fresnel = 0.022 + 0.978 * pow(1.0 - facing, 5.0);
  vec3 r = reflect(dir, n);
  r.y = max(r.y, 0.004);

  // Waves too small to resolve still stretch a light down the water: five taps along the height.
  float rough = 0.007 + 0.036 * smoothstep(3.0, 45.0, dist) * mix(0.5, 1.0, ruffle);
  float lod = 0.95 + 1.1 * smoothstep(6.0, 60.0, dist);
  vec3 seen = mirrored(r, lod) * 0.30;
  seen += mirrored(r + vec3(slope.x * 0.3, rough, 0.0), lod) * 0.22;
  seen += mirrored(vec3(r.x, max(r.y - rough, 0.003), r.z), lod) * 0.22;
  seen += mirrored(r + vec3(-slope.x * 0.4, rough * 2.4, 0.0), lod + 0.8) * 0.13;
  seen += mirrored(vec3(r.x, max(r.y - rough * 2.4, 0.002), r.z), lod + 0.8) * 0.13;

  // Dark, slightly green water; the lantern looks a little way into it.
  vec3 lamp = uLanternAt - vAt;
  float reach = dot(lamp, lamp);
  vec3 body = vec3(0.0012, 0.0042, 0.0060) + uLantern * vec3(0.012, 0.010, 0.006) / (0.8 + reach) + uAccent * 0.006;
  body += vec3(0.0035, 0.0068, 0.0014) * uSwarm;
  vec3 c = mix(body, seen, fresnel);

  // The lantern on the ripples: a warm sheen beside the hull, broken into sparks.
  vec3 sharp = reflect(dir, normalize(vec3(-slope.x - fine.x * uChop * 1.6, 1.0, -slope.y - fine.y * uChop * 1.6)));
  float toLamp = max(dot(sharp, lamp / sqrt(reach)), 0.0);
  float sheen = pow(toLamp, 9.0);
  c += uLantern * (sheen * 0.016 + glints(p * 2.6, min(1.0, sheen * 1.5)) * 0.085 + pow(toLamp, 160.0) * 0.16) / (1.0 + 0.16 * reach);

  // The moon's path: narrow, silver, longest towards the horizon and lost before the reader.
  float below = -dir.y;
  float away = atan(dir.x, -dir.z) - atan(uMoonDir.x, -uMoonDir.z);
  float lane = 0.022 + 0.16 * below;
  float path = exp(-away * away / (lane * lane)) * smoothstep(0.004, 0.022, below) * (1.0 - smoothstep(0.085, 0.215, below));
  c += uMoon * vec3(1.0, 1.0, 0.98) * glints(p, path) * (0.30 + 0.75 * path);

  float clear = clearness(vAt);
  oColor = vec4(mix(texture(uAir, gl_FragCoord.xy * uScreen).rgb, c, clear), 1.0);
}
