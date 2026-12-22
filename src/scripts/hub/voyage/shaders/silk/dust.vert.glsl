// Fine dust falling along the strands.
uniform sampler2D uLive;
out vec2 vPlace;
out vec4 vColor;
void main() {
  float id = float(gl_InstanceID), time = uView.w;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  int i = int(h1(id) * STRANDS);
  float k = fract(h1(id + 5000.0) + time * (0.012 + 0.02 * h1(id + 9000.0))) * (POINTS - 1.0);
  vec4 a = texelFetch(uLive, ivec2(int(k), i), 0), b = texelFetch(uLive, ivec2(min(int(k) + 1, int(POINTS) - 1), i), 0);
  vec3 p = mix(a.xyz, b.xyz, fract(k));
  float off = 3.0 + 22.0 * sq(h1(id + 300.0)), an = h1(id + 77.0) * 6.28 + time * 0.3;
  p += vec3(cos(an) * off, sin(an) * off, off * 3.0);
  float r = 0.42 + 0.42 * sq(h1(id + 31.0)) + max(0.0, abs(p.z - 10.0) - 45.0) * 0.005;
  float glint = 0.5 + 0.5 * sin(time * 2.0 * h1(id + 12.0) + id);
  float light = 0.15 * smoothstep(0.0, 0.25, mix(lightOf(a.w), lightOf(b.w), fract(k))) * glint / (r * r);
  vColor = vec4(mix(vec3(1.0, 0.66, 0.30), vec3(1.0, 0.9, 0.75), h1(id + 21.0)) * light, 0.0);
  vPlace = q * 2.4;
  gl_Position = onScreen(p.xy + q * r * 2.4);
}
