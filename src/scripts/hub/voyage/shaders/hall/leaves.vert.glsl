// Loose leaves in the air and the leaf that turns in the great book. A leaf lies on three axes given in
// page px; it curls as it flies, or bends round the book's spine as it turns.
layout(location = 0) in vec2 aAt;      // 0..1 across and down the leaf
layout(location = 1) in vec4 aPlace;   // middle (or foot of the spine) and the axis across
layout(location = 2) in vec4 aAxes;    // the axis down and the axis towards the reader
layout(location = 3) in vec4 aBend;    // curl and its phase, or progress of the turn; 1 for a turning leaf; burnt share
layout(location = 4) in vec4 aUv;
layout(location = 5) in vec4 aTone;    // sheet, brightness, solidity, seed
out vec3 vUv;
out vec2 vLeaf;
out float vShade;
flat out vec4 vBend;
flat out vec4 vTone;
void main() {
  vec3 at, normal;
  if (aBend.z < 0.5) {
    vec2 q = aAt - 0.5;
    float a = q.x * 3.1 + q.y * 1.4 + aBend.y;
    at = vec3(q, aBend.x * (0.22 * sin(a) + 0.5 * q.y * q.y));
    normal = normalize(vec3(-aBend.x * 0.68 * cos(a), -aBend.x * (0.31 * cos(a) + q.y), 1.0));
  } else {
    // The far edge follows the hand; near the spine the paper lags behind.
    float lead = 3.14159 * clamp(aBend.x * 1.25, 0.0, 1.0), lag = 3.14159 * clamp(aBend.x * 1.25 - 0.25, 0.0, 1.0);
    float bend = (lead - lag) * 1.6, start = lag + 0.12 * sin(3.14159 * aBend.x);
    float angle = start + bend * aAt.x;
    vec2 arc = abs(bend) < 0.01 ? aAt.x * vec2(cos(start), sin(start)) : vec2(sin(angle) - sin(start), cos(start) - cos(angle)) / bend;
    at = vec3(arc.x, aAt.y - 0.5, arc.y);
    normal = vec3(-sin(angle), 0.0, cos(angle));
  }
  vec2 page = aPlace.xy + aPlace.zw * at.x + aAxes.xy * at.y + aAxes.zw * at.z;
  vec3 x = vec3(aPlace.zw, 0.0), y = vec3(aAxes.xy, 0.0);
  float across = length(aPlace.zw), down = length(aAxes.xy), front = length(aAxes.zw);
  // Light falls from the upper left and a little from the front.
  vec2 lean = aPlace.zw / max(across, 1.0) * normal.x + aAxes.xy / max(down, 1.0) * normal.y + aAxes.zw / max(front, 1.0) * normal.z;
  vShade = 0.62 + 0.38 * clamp(abs(normal.z) * 0.7 - lean.x * 0.45 - lean.y * 0.6, -0.4, 1.0);
  vUv = vec3(mix(aUv.xy, aUv.zw, aAt), aTone.x);
  vLeaf = aAt;
  vBend = aBend;
  vTone = aTone;
  gl_Position = toScreen(page);
}
