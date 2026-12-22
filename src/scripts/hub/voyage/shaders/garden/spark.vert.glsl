// Pollen, glow-worms, wing dust: points of light with a size in metres.
layout(location = 0) in vec4 aPlace;   // place; radius
layout(location = 1) in vec4 aTone;    // light; -
uniform vec2 uPixel;                   // one px in window heights; aspect
out vec2 vQ;
flat out vec3 vTone;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec4 c = project(aPlace.xyz);
  float size = aPlace.w * uLens.x / c.w;
  float shown = max(size, uPixel.x * 1.1);
  vQ = q;
  vTone = aTone.rgb * min(1.0, (size * size) / (shown * shown)) * (1.0 - veil(aPlace.xyz)) * smoothstep(0.2, 0.7, c.w);
  gl_Position = c + vec4(q * shown * 3.4 * vec2(2.0 / uPixel.y, 2.0) * c.w, 0.0, 0.0);
}
