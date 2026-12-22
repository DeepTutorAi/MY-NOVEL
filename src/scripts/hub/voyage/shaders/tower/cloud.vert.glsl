#version 300 es
precision highp float;
uniform vec4 uAt;      // centre x, foot y, distance, width
uniform vec4 uLook;    // height, turned round (1), strength, share that melts into the air
out vec2 vUvp; out vec4 vAirCol; out vec3 vDomeLit, vBehind, vSide; out float vStrength; flat out float vEdge;
//AIR
//SKY
// All light is worked out at the corners; a pixel only weighs its three shares.
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); float x = uAt.x + (c.x - .5) * uAt.w, y = uAt.y + c.y * uLook.x, z = uAt.z; bool turned = uLook.y > .5;
  vUvp = vec2(turned ? 1. - c.x : c.x, c.y); vec3 to = vec3(x, y - uSunCol.w, -z); float dist = length(to); vec3 d = to / dist;
  vec2 f = normalize(d.xz), u = normalize(uSun.xz); float side = f.x * u.y - f.y * u.x, back = clamp(dot(u, f), 0., 1.), left = turned ? max(side, 0.) : max(-side, 0.);
  vDomeLit = uDome.rgb * 1.5 + uSunCol.rgb * .15 * (1. - back); vBehind = uSunCol.rgb * (.14 * back + 1.15 * pow(back, mix(40., 12., uGlow.w))) + uGlow.rgb * vec3(1., .82, .55) * pow(back, mix(140., 60., uGlow.w)) * .8; vSide = uSunCol.rgb * 1.08 * left;
  float far = 1. - exp(-max(dist - 500., 0.) / uLook.w), haze = 1. - exp(-hazeDepth(max(y, uHazeSun.w + 1.), dist) * mix(1., .25, step(uSunCol.w, uHazeSun.w))); vec3 hz = horizonCol(d), near = mix(hazeCol(d), hz, smoothstep(900., 7500., dist));
  vAirCol = vec4(hz * .84 * far * (1. - haze) + near * haze, (1. - far) * (1. - haze)); vEdge = uGlow.w; vStrength = uLook.z * smoothstep(40., 260., dist);
  gl_Position = vec4(uProj.x * x, uProj.y * (y - uSunCol.w) + uProj.z * z, z * 1.0004 - 2. * uProj.w, z);
}
