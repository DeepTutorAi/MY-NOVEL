// The moonflower: one sheet that is a furled spindle when shut and a five-pointed trumpet when open.
layout(location = 0) in vec2 aAt;
layout(location = 1) in vec4 aPlace;  // foot of the bloom; size
layout(location = 2) in vec4 aFacing; // where it looks; seed
layout(location = 3) in vec4 aState;  // open, light it has kept, sway, -
out vec3 vWorld;
out vec3 vNormal;
out vec2 vAt;
flat out vec3 vState;                 // open, kept light, moonlight here

vec3 at(float turn, float v) {
  float o = aState.x;
  float seed = aFacing.w;
  float th = turn * 2.0 * PI;
  float lobe = 0.5 + 0.5 * cos(5.0 * th);
  float ro = v < 0.52 ? mix(0.040, 0.135, smoothstep(0.0, 0.52, v)) : 0.135 + 0.865 * pow((v - 0.52) / 0.48, 1.45);
  float zo = v < 0.52 ? v / 0.52 * 0.92 : 0.92 + 0.30 * sin(min((v - 0.52) / 0.48, 1.0) * 2.35);
  float tip = smoothstep(0.78, 1.0, v);
  ro *= 1.0 + tip * (0.24 * pow(lobe, 7.0) - 0.060);
  zo += 0.075 * (lobe * lobe - 0.5) * smoothstep(0.56, 0.95, v) - tip * 0.05 * pow(lobe, 6.0);
  float rb = mix(0.040, 0.105, smoothstep(0.0, 0.42, v)) * (1.0 - 0.86 * smoothstep(0.50, 1.0, v)) * (1.0 - 0.42 * (1.0 - lobe) * smoothstep(0.3, 0.6, v));
  float zb = v * 1.70;
  float k = smoothstep(0.0, 1.0, o);
  float r = mix(rb, ro, k * k * (0.35 + 0.65 * k)) * (1.0 - 0.16 * (1.0 - lobe) * smoothstep(0.45, 0.75, v) * (1.0 - k));
  float z = mix(zb, zo, k);
  r += 0.012 * sin(th * 3.0 + seed * 9.0) * smoothstep(0.7, 1.0, v) * k;
  z += 0.03 * sin(th * 2.0 + seed * 7.0) * smoothstep(0.7, 1.0, v) * k;
  th += (1.0 - o) * 2.6 * smoothstep(0.28, 1.0, v) + seed * 6.0;
  return vec3(cos(th) * r, sin(th) * r, z) * aPlace.w;
}

void main() {
  vec3 p = at(aAt.x, aAt.y);
  vec3 n = normalize(cross(at(aAt.x + 0.012, aAt.y) - p, at(aAt.x, aAt.y + 0.02) - p));
  float gust = (sin(uEye.w * 0.9 + aPlace.x * 0.7 + aPlace.z * 0.45) + 0.45 * sin(uEye.w * 2.3 + aPlace.x * 1.9)) * uMoonD.w;
  vec3 d = normalize(aFacing.xyz + vec3(0.10 * gust, 0.0, 0.0));
  vec3 s = normalize(cross(d, vec3(0.13, 0.99, 0.05)));
  mat3 turn = mat3(s, cross(s, d), d);
  vec3 foot = aPlace.xyz + vec3(aState.z * gust, 0.0, 0.0);
  vWorld = foot + turn * p;
  vNormal = turn * n;
  vAt = aAt;
  vState = vec3(aState.xy, mix(0.45, 1.0, bars(foot)) * open(foot));
  gl_Position = project(vWorld);
}
