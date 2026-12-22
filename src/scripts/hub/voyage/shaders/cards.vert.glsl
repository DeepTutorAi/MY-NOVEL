layout(location = 0) in vec4 aAt;    // centre x, bottom y, z, kind
layout(location = 1) in vec4 aSize;  // width, height, plate layer, mirrored
layout(location = 2) in vec4 aLook;  // seed, moonlight, link, lift or parent seed
uniform mat4 uView;
uniform float uPixels;     // pixels a metre covers one metre from the eye
uniform float uShare;      // share of the fireflies this pass draws
uniform sampler2D uFlash;  // per firefly: start, attack, decay, peak
out vec3 vAt;
out vec2 vUv;
out vec3 vWarm;
out vec3 vTint;
flat out vec4 vLook;
flat out vec3 vKind;       // kind, layer, blur

// Places in PLATES (canal-core.ts) of the two plates that only belong at one distance.
const float FAR_BANK = 7.0;
const float BRANCH = 8.0;
// The covered boats (two plates), the lily bed that lies on the water and its flowers.
const float BARGE = 10.0;
const float LILY = 12.0;
const float BLOOM = 13.0;
uniform vec4 uTouch;       // where the reader touched the water: x, z, strength

vec2 sway(float y, float seed) {
  float h = max(y, 0.0);
  float slow = sin(uTime * 0.47 + seed * 40.0) + 0.5 * sin(uTime * 1.13 + seed * 71.0);
  return vec2(slow, 0.35 * sin(uTime * 0.71 + seed * 23.0)) * uWind * h * 0.0042;
}

float envelope(vec4 f) {
  float tau = uClock - f.x - aLook.x * 0.13;
  if (tau <= 0.0) return 0.0;
  if (tau < f.y) return smoothstep(0.0, f.y, tau) * f.w;
  return (1.0 - smoothstep(0.0, f.z, tau - f.y)) * f.w;
}

// Where a boat is now, and how its hull rides: x across the hull, -0.5 to 0.5.
vec2 afloat(int slot, float across) {
  float phase = float(slot) * 2.3;
  return vec2(uHouses[slot].x, 0.022 * sin(uTime * 0.83 + phase) + across * 0.055 * sin(uTime * 0.61 + phase * 1.7));
}

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  int kind = int(aAt.w);
  vLook = aLook;
  vUv = corner;
  vWarm = vec3(0.0);
  vTint = vec3(0.0);
  float dist = uEye.z - aAt.z;
  vKind = vec3(aAt.w, aSize.z, 0.0);
  vec3 p = aAt.xyz;

  if (kind == 1) {
    // Many are faint, a few carry the tree; the light tier and the mirror draw only part of them.
    float rank = fract(aLook.x * 13.71);
    float power = fract(aLook.x * 7.31);
    if (rank > uShare && aSize.z < 0.5) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    int id = int(aLook.z);
    ivec2 size = textureSize(uFlash, 0);
    float e = envelope(texelFetch(uFlash, ivec2(id % size.x, id / size.x), 0));
    float drift = uTime * 0.5 + aLook.x * 50.0;
    p.xy += sway(p.y, aLook.w) + aSize.z * vec2(sin(drift), 0.6 * cos(drift * 1.3));
    float light = (e + 0.07) * pow(clearness(p), 0.55) * (0.20 + 1.45 * power * power * power);
    vec4 at = uView * vec4(p, 1.0);
    if (light < 0.0035) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    // Never thinner than a few pixels: a far light gets weaker, not smaller. Only loose ones
    // near the eye are larger than a point.
    float pixels = uPixels / max(dist, 0.5);
    float radius = 0.08 + 0.12 * power * power + 0.5 * aSize.z;
    float wide = max(min(radius * (0.5 + 0.8 * sqrt(light)), dist * 0.035), 3.0 / pixels);
    vKind.z = pixels * wide;
    p.xy += (corner - 0.5) * 2.0 * wide;
    vTint = mix(vec3(0.16, 0.74, 0.22), vec3(0.66, 0.93, 0.15), smoothstep(0.15, 0.9, e)) * light;
  } else if (kind == 2) {
    if (aSize.z >= BARGE) p.xy += afloat(int(-aLook.z) - 2, 0.0);
    p.xy += (corner - 0.5) * aSize.xy;
    float seen = pow(clearness(aAt.xyz), 0.8);
    if (aLook.z > -1.5) {
      // A lamp far down the canal, gone before anyone could ask what carries it.
      vTint = uWindow * aLook.y * sqrt(seen) * smoothstep(30.0, 52.0, dist);
    } else {
      vTint = lamplight(int(-aLook.z) - 2) * aLook.y * seen;
    }
  } else {
    bool lily = kind == 0 && aSize.z == LILY;
    float open = 1.0;
    float lit = 0.0;
    if (kind == 0 && aSize.z >= LILY) {
      vec2 off = p.xz - uTouch.xy;
      lit = uTouch.z * exp(-dot(off, off) / 7.0);
    }
    if (kind == 0 && aSize.z == BLOOM) {
      // The flowers open as the boat comes near, each at its own moment: narrow and upright, then wide.
      open = 1.0 - smoothstep(13.0, 22.0, dist + 6.0 * aLook.x);
      open = max(open, smoothstep(0.15, 0.7, lit));
    }
    if (lily) p += vec3((corner.x - 0.5) * aSize.x, 0.05, (0.5 - corner.y) * aSize.y);
    else p.xy += vec2((corner.x - 0.5) * aSize.x * mix(0.30, 1.0, open), corner.y * aSize.y * mix(1.15, 1.0, open));
    if (kind == 0 && aSize.z >= BARGE && aSize.z < LILY) p.xy += afloat(int(-aLook.z) - 2, corner.x - 0.5);
    else if (kind == 0 && aSize.z >= LILY) p.y += 0.006 * sin(uTime * 0.9 + p.x * 1.7 + p.z);
    else if (kind == 0) {
      p.xy += aLook.z > -1.5 ? sway(p.y, aLook.x) * (aLook.w > 0.0 ? 1.8 : 1.0) : vec2(0.0);
    }
    if (kind == 0) {
      if (aSize.w > 0.5) vUv.x = 1.0 - vUv.x;
      // Close growth goes out of focus, the way an eye set on the far water sees it.
      vKind.z = clamp((5.2 - dist) * 1.15, 0.0, 4.2);
      // It leaves the view before it reaches the lens.
      vTint.x = smoothstep(1.3, 2.3, dist);
      if (aSize.z == FAR_BANK) vTint.x = smoothstep(46.0, 74.0, dist);
      if (aSize.z == BRANCH) {
        // Overhead twigs come in out of focus from above the frame; their plate is soft already.
        vTint.x *= 1.0 - smoothstep(4.6, 6.4, dist);
        vKind.z *= 0.95;
      }
      if (aSize.z >= LILY) {
        if (lily) {
          vKind.z = 0.0;
          vTint.x = smoothstep(2.8, 5.0, dist);
        }
        vTint.yz = vec2(open, lit);
      }
      if (vTint.x <= 0.0) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      for (int i = 0; i < 8; i++) {
        vec3 to = vec3(uHouses[i].x, 2.1, uHouses[i].y) - p;
        float reach = dot(to, to);
        vWarm += lamplight(i) * 1.8 / (3.5 + reach * (1.0 + 0.05 * reach));
      }
    }
  }
  vAt = p;
  gl_Position = uView * vec4(p, 1.0);
}
