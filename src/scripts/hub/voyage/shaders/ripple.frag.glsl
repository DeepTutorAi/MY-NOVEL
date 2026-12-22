#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D uLast;
uniform vec4 uPond;      // centre x and z, size
uniform vec4 uDrops[8];  // x, z, radius, push
uniform int uCount;
uniform float uCalm;

// The wave equation on a patch of water that travels with the boat: the texture repeats, so a
// point keeps its texel while the patch moves over it. x height, y last height, zw slopes.
void main() {
  vec2 px = 1.0 / vec2(textureSize(uLast, 0));
  vec4 c = texture(uLast, vUv);
  float l = texture(uLast, vUv - vec2(px.x, 0.0)).x;
  float r = texture(uLast, vUv + vec2(px.x, 0.0)).x;
  float d = texture(uLast, vUv - vec2(0.0, px.y)).x;
  float u = texture(uLast, vUv + vec2(0.0, px.y)).x;
  float next = 2.0 * c.x - c.y + 0.21 * (l + r + d + u - 4.0 * c.x);

  vec2 rel = fract(vUv - uPond.xy / uPond.z + 0.5) - 0.5;
  float edge = max(abs(rel.x), abs(rel.y));
  next *= uCalm * mix(1.0, 0.86, smoothstep(0.38, 0.5, edge));
  vec2 at = uPond.xy + rel * uPond.z;
  for (int i = 0; i < uCount; i++) {
    vec2 q = (at - uDrops[i].xy) / uDrops[i].z;
    next += uDrops[i].w * exp(-dot(q, q) * 2.0);
  }
  float cell = uPond.z * px.x;
  oColor = vec4(clamp(next, -0.4, 0.4), c.x, (r - l) / (2.0 * cell), (u - d) / (2.0 * cell));
}
