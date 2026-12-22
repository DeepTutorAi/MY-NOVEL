in vec3 vNormal;
in vec3 vAt;
flat in float vPart;
in float vAlong;
in float vAcross;
out vec4 oColor;
uniform vec3 uMoon;
uniform vec3 uCandle;
uniform float uWarm;     // how much of the hall's candles reaches it now

float lobe(vec3 r, vec3 from, float sharp) { return pow(max(dot(r, normalize(from)), 0.0), sharp); }

void main() {
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(vec3(0.0, 0.0, 7.4) - vAt);
  if (dot(n, eye) < 0.0) n = -n;
  float grain = noise(vec2(vAlong * 60.0, vAcross * 9.0 + vPart * 5.0));
  float worn = noise(vec2(vAlong * 6.0, vPart * 7.0) + vAcross * 1.5);
  // Turned brass is never quite flat: the light on it wanders a little.
  n = normalize(n + 0.05 * vec3(grain - 0.5, worn - 0.5, 0.0));
  vec3 r = reflect(-eye, n);
  // The dome is a dim blue room with a warm floor; the hall's candles and the moon stand in it.
  vec3 room = uMoon * mix(0.006, 0.055, smoothstep(-0.3, 0.9, r.y)) + uCandle * 0.075 * smoothstep(0.1, -0.9, r.y);
  room += uCandle * uWarm * (1.25 * lobe(r, vec3(-0.62, -0.50, 0.60), 5.0) + 7.5 * lobe(r, vec3(-0.55, -0.28, 0.78), 60.0));
  room += uCandle * uWarm * 1.1 * lobe(r, vec3(0.80, -0.45, 0.40), 9.0);
  room += uMoon * (0.36 * lobe(r, vec3(0.70, 0.58, 0.42), 7.0) + 3.2 * lobe(r, vec3(0.60, 0.62, 0.50), 80.0) + 0.42 * lobe(r, vec3(-0.75, 0.42, -0.5), 6.0));
  vec3 brass = mix(vec3(0.92, 0.61, 0.25), vec3(0.36, 0.22, 0.10), smoothstep(0.42, 0.85, worn * 0.65 + grain * 0.4));
  // A bright turned edge, a groove inside it, and the marks of the degrees.
  float in_ = min(vAcross, 1.0 - vAcross);
  if (vPart < 1.5) {
    room *= 1.0 + 1.5 * (1.0 - smoothstep(0.05, 0.10, in_));
    room *= 1.0 - 0.55 * smoothstep(0.03, 0.0, abs(in_ - 0.17));
    float mark = abs(fract(vAlong * 11.46) - 0.5);
    room *= 1.0 - 0.6 * smoothstep(0.44, 0.48, mark) * step(0.2, vAcross) * step(vAcross, 0.52);
  }
  float rim = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
  vec3 c = mix(brass, vec3(1.0, 0.92, 0.8), rim * 0.5) * room * (0.8 + 0.4 * grain);
  // The far side of the rings stands in the shade of the near one.
  c *= mix(0.34, 1.0, smoothstep(-0.9, 0.4, vAt.z));
  oColor = vec4(min(c, vec3(4.0)), 1.0);
}
