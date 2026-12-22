// Upright pictures: plants, trees, walls, lanterns, and the soft things between them. A grid, so that wind bends
// them and far lanterns light them corner by corner.
layout(location = 0) in vec4 aPlace;  // foot x, y, z; width, negative when mirrored
layout(location = 1) in vec4 aUv;     // left, top, right, bottom in its sheet
layout(location = 2) in vec4 aForm;   // sheet + softness / 10, height, share below the foot, actor
layout(location = 3) in vec4 aLight;  // scale of its light, of its own light, share of moon, share of lanterns
layout(location = 4) in vec4 aTint;   // colour; metres its top gives way to the wind
uniform vec4 uActor[24];              // moved by x, y; turned; strength
uniform vec4 uSheets;                 // 1 for each sheet that has arrived
uniform float uCores;
uniform sampler2DArray uLight;

out vec2 vUv;
out vec3 vWorld;
out vec3 vFog;                        // veil; height above the soil; moonlight here
out vec3 vBehind;
out vec3 vLeft;
out vec3 vRight;
out vec3 vFront;
flat out vec4 vForm;                  // sheet, blur, own light, alpha
flat out vec4 vGain;                  // scale, moon, lanterns, strength
flat out vec3 vTint;

const ivec2 CELLS = ivec2(4, 6);

void main() {
  vec2 q = vec2(float(gl_VertexID % (CELLS.x + 1)) / float(CELLS.x), float(gl_VertexID / (CELLS.x + 1)) / float(CELLS.y));
  float width = abs(aPlace.w);
  int actor = int(aForm.w);
  vec4 moved = actor < 0 ? vec4(0.0, 0.0, 0.0, 1.0) : uActor[actor];
  float sheet = floor(aForm.x);
  float d = uEye.z - aPlace.z;
  bool here = sheet < 0.0 || uSheets[int(sheet)] > 0.0;
  if (!here || d < 0.3 || moved.w <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 s = vec2((q.x - 0.5) * width, (q.y - aForm.z) * aForm.y);
  // Lanterns swing about their ring; the glow of a flame (0.95 of its lantern wide) follows from the same point.
  float pivot = sheet < -1.5 ? 0.158 * width : (0.93 - aForm.z) * aForm.y;
  s.y -= pivot;
  s = mat2(cos(moved.z), sin(moved.z), -sin(moved.z), cos(moved.z)) * s;
  s.y += pivot;
  float gust = sin(uEye.w * 0.9 + aPlace.x * 0.7 + aPlace.z * 0.45) + 0.45 * sin(uEye.w * 2.3 + aPlace.x * 1.9 + q.x * 2.0);
  // Hanging things have less than nothing here: their lower end moves.
  float loose = aTint.w < 0.0 ? 1.0 - q.y : q.y;
  s.x += aTint.w * uMoonD.w * gust * loose * loose;
  vWorld = aPlace.xyz + vec3(s + moved.xy, 0.0);
  gl_Position = project(vWorld);

  vUv = vec2(mix(aUv.x, aUv.z, aPlace.w < 0.0 ? 1.0 - q.x : q.x), mix(aUv.w, aUv.y, q.y));
  if (sheet < 0.0) vUv = q;
  float soft = fract(aForm.x) * 10.0;
  // What the reader brings, what opens and the bough come in softly; everything else is always there.
  float come = actor < 4 ? 1.0 : min(1.0, moved.w * 2.5);
  vForm = vec4(sheet, soft + max(0.0, 1.7 - d) * 2.2, aLight.y, smoothstep(0.3, 0.85, d) * come);
  vGain = vec4(aLight.x, aLight.z, aLight.w, moved.w);
  vTint = aTint.rgb;
  float shade = mix(mix(0.22, 1.0, bars(vWorld)), 1.0, smoothstep(0.5, 3.5, vWorld.y)) * open(vWorld);
  vFog = vec3(veil(vWorld), vWorld.y - ground(vWorld.xz), shade);

  vBehind = vLeft = vRight = vFront = vec3(0.0);
  for (int i = int(uCount.y); i < int(uCount.x); i++) {
    vec3 l = uLamp[i].xyz - vWorld;
    float d2 = dot(l, l) + 0.05;
    vec3 n = l * inversesqrt(d2);
    vec4 w = max(vec4(dot(n, vec3(-0.18, 0.52, -0.84)), dot(n, vec3(-0.85, 0.10, 0.53)), dot(n, vec3(0.85, 0.10, 0.53)), dot(n, vec3(0.0, 0.22, 0.98))), 0.0);
    w *= w;
    w /= dot(w, vec4(1.0)) + 0.12;
    vec3 c = uGlow[i].rgb / (d2 + 0.10);
    vBehind += c * w.x * 0.75;
    vLeft += c * w.y;
    vRight += c * w.z;
    vFront += c * w.w;
  }
}
