in vec4 vColor;
in vec3 vAcross;
in vec2 vWeave;
out vec4 oColor;

void main() {
  float e = exp(-0.5 * vAcross.x * vAcross.x), light = vColor.a;
  if (vAcross.z > 1.5) {
    // Cloth: over one warp thread and under the next, each row a step further. Strands become cloth over some 80 px.
    float u = (vWeave.x - 0.3) / 0.7;
    light *= mix(1.0, 0.86 + 0.30 * sin(u * 900.0 + vWeave.y * 1.571), smoothstep(0.0, 0.18, u));
  } else if (vAcross.z > 0.5) {
    // Scales: rows along the fish, every other one half a scale further, each bright at its rounded rim.
    float s = 1.0 - pow(max(0.0, 1.0 - (vWeave.x - 0.46) / 0.54), 1.35);
    if (vWeave.x > 0.46) {
      float r = vWeave.y / 1344.0 * 13.0, across = fract(r) - 0.5;
      float f = fract(s * 25.0 + 0.5 * mod(floor(r), 2.0) + 1.1 * across * across);
      float rim = smoothstep(0.0, 0.12, f) * pow(1.0 - f, 1.4) * (1.0 - 1.6 * across * across);
      light *= mix(1.0, 0.42 + 2.1 * rim, smoothstep(0.05, 0.16, s) * (1.0 - smoothstep(0.70, 0.77, s)));
    }
  }
  oColor = vec4(vColor.rgb * e * light, e * vAcross.y);
}
