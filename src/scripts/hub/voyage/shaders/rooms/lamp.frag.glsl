in vec3 vOn;
in vec3 vAt;
flat in int vFace;
flat in float vLevel;
out vec4 oColor;

void main() {
  vec2 q = vFace == 1 || vFace == 2 ? vOn.zy : vFace == 3 ? vOn.xz : vOn.xy;
  float px = length(fwidth(q)), soft = max(0.0015, px);
  // Dark wood along the edges, thin bars across the paper, a foot below.
  float wood = max(smoothstep(0.0995 - soft, 0.0995 + soft, abs(q.x)), smoothstep(0.310 - soft, 0.310 + soft, abs(vOn.y)));
  wood = max(wood, 0.8 * max(smoothstep(0.0038 + soft, 0.0038 - soft, abs(q.x)), smoothstep(0.0038 + soft, 0.0038 - soft, abs(abs(vOn.y) - 0.12))));
  wood = max(wood, smoothstep(-0.24 + px, -0.24 - px, vOn.y));
  float heart = exp(-pow((vOn.y + 0.02) / 0.23, 2.0));
  vec3 paper = mix(vec3(0.80, 0.25, 0.06), vec3(1.0, 0.62, 0.27), heart) * (0.32 + 0.62 * heart) * (0.92 + 0.16 * vn(vOn.xy * 60.0 + vOn.z * 40.0));
  oColor = vec4(mix(paper * 1.12 * vLevel, vec3(0.022, 0.013, 0.010), wood) + haze(vAt), distance(vAt, uEye));
}
