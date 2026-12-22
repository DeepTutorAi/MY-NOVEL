in vec2 vAt;
in vec4 vTint;
flat in vec4 vHow;
out vec4 oColor;
uniform vec3 uMoon;
uniform float uDraught;
void main() {
  vec3 c;
  if (vHow.x < 0.5) {
    // A flame: y runs up from the wick at 0 to the tip near 1.6, bent by the air and trembling at the top.
    float y = 0.35 - vAt.y;
    float up = clamp(y / 1.7, 0.0, 1.0);
    float sway = (noise(vec2(vHow.w * 17.0, uTime * 1.9 - y * 0.9)) - 0.5) * 0.36 + uDraught * 0.55;
    float x = vAt.x - sway * up * up;
    float wide = 0.265 * pow(up, 0.42) * pow(max(1.0 - up, 0.0), 0.72) * 1.75 + 0.012;
    float body = 1.0 - smoothstep(0.55, 1.0, abs(x) / wide);
    body *= step(0.0, y) * smoothstep(1.72, 1.45, y);
    vec3 hot = mix(vec3(1.0, 0.70, 0.30), vec3(1.0, 0.44, 0.09), smoothstep(0.25, 1.0, up));
    c = mix(vec3(0.10, 0.2, 1.0) * 0.35, hot * 9.0, smoothstep(0.02, 0.24, up)) * body * vTint.x;
  } else if (vHow.x < 1.5) {
    float q = vAt.x;
    float drift = uTime * 0.05 + vTint.w * 9.0;
    float streak = 0.72 + 0.20 * sin(q * 8.5 + 1.3 + drift) * sin(q * 3.55 - drift * 0.6) + 0.10 * sin(q * 23.0 - drift * 1.7);
    float fade = smoothstep(-0.06, 0.10, vAt.y) * clamp((1.12 - vAt.y) / 0.75, 0.0, 1.0);
    c = uMoon * vec3(1.18, 1.05, 0.81) * exp(-pow(abs(q * 1.05), 3.2) * 4.0) * streak * fade * vTint.z;
  } else {
    float d = dot(vAt, vAt);
    c = vTint.rgb * vTint.w * (vHow.x < 2.5 ? exp(-d * 1.4) : exp(-d * 2.6) * 2.2 + 0.5 * exp(-d * 0.7));
  }
  oColor = vec4(c, 0.0);
}
