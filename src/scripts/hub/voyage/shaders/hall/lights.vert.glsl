// Everything made of light alone. Flames stand on their wicks, shafts of moonlight cross the hall, dust drifts, sparks fly.
layout(location = 0) in vec4 aBox;    // flame, spark: middle and size; shaft: from and to; dust: seeds
layout(location = 1) in vec4 aUv;     // shaft: widths, strength, seed; spark: colour and strength
layout(location = 2) in vec4 aHow;    // kind (0 flame, 1 shaft, 2 dust, 3 spark), speed, lamp, seed
uniform vec4 uLevels[32];
uniform sampler2D uLamps;
uniform float uDust;
out vec2 vAt;
out vec4 vTint;
flat out vec4 vHow;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vHow = aHow;
  vTint = aUv;
  vec2 page;
  if (aHow.x < 0.5) {
    int i = int(aHow.z);
    vTint = vec4(uLevels[i >> 2][i & 3] * flicker(aHow.w));
    vAt = corner * vec2(1.0, 2.0) + vec2(0.0, -0.9);
    page = aBox.xy + vAt * aBox.z * 0.5;
    if (vTint.x < 0.004) page = vec2(1e6);
  } else if (aHow.x < 1.5) {
    vec2 way = aBox.zw - aBox.xy;
    float along = corner.y * 0.5 + 0.5;
    float wide = mix(aUv.x, aUv.y, along);
    vAt = vec2(corner.x, along * 1.16 - 0.06);
    page = aBox.xy + way * vAt.y + normalize(vec2(-way.y, way.x)) * corner.x * wide;
  } else if (aHow.x < 2.5) {
    // Dust keeps its place on the page while the reader scrolls by, and wraps round the screen's edges.
    float depth = 0.75 + 0.5 * aBox.z;
    vec2 span = uView.xy + 60.0;
    vec2 at = aBox.xy * span + vec2(sin(uTime * 0.21 + aBox.w * 40.0) * 26.0 + uTime * 1.6, sin(uTime * 0.13 + aBox.w * 70.0) * 20.0 + uTime * (2.0 - 3.6 * aBox.z));
    at.y -= uView.w * depth;
    at = mod(at, span) - 30.0;
    page = vec2(at.x - uView.x * 0.5, at.y + uView.z);
    float size = 1.0 + 2.6 * aBox.z * aBox.z;
    vAt = corner * 2.2;
    float lit = textureLod(uLamps, vec2(at.x / uView.x, 1.0 - at.y / uView.y), 0.0).a;
    vTint = vec4(vec3(0.030, 0.034, 0.050) + vec3(1.0, 0.52, 0.2) * min(lit * 1.6, 0.35), uDust * (0.5 + 0.5 * sin(uTime * 0.7 + aBox.w * 90.0)));
    page += vAt * size;
    vHow.y = 1.0;
  } else {
    vAt = corner * 3.0;
    page = aBox.xy + vAt * aBox.z;
  }
  page.y = pageY(page.y, aHow.x > 1.5 && aHow.x < 2.5 ? 1.0 : aHow.y);
  gl_Position = toScreen(page);
}
