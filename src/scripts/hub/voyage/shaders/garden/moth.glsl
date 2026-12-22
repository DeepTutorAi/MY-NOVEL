layout(std140) uniform Moths {
  vec4 uAt[16];     // place; size (span of the wings in m)
  vec4 uFacing[16]; // where it looks; turn of the fore wings
  vec4 uBack[16];   // up; turn of the hind wings
  vec4 uWing[16];   // bend, sweep, wave of the tails, alpha
};
vec3 seat(int i, vec3 p) {
  vec3 f = uFacing[i].xyz;
  vec3 r = normalize(cross(f, uBack[i].xyz));
  return uAt[i].xyz + mat3(r, f, cross(r, f)) * (p * uAt[i].w / 11.0);
}
