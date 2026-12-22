#version 300 es
precision highp float;
in vec2 vUvp; in vec4 vAirCol; in vec3 vDomeLit, vBehind, vSide; in float vStrength; flat in float vEdge; // how far the sun reaches into the cloud: only the rims at dawn
out vec4 oColor;
uniform sampler2D uShares;   // square roots of: dome, sun behind, sun from the left; coverage
uniform float uFoot;         // how far up its foot has dissolved
void main() {
  vec4 t = texture(uShares, vUvp); float a = t.a * vStrength * smoothstep(.0, uFoot, vUvp.y); if (a < .003) discard;
  vec3 s = t.rgb * t.rgb * 2.5; s.g *= vEdge + (1. - vEdge) * min(s.g, 1.3) * .85; oColor = vec4(((vDomeLit * s.r + vBehind * s.g + vSide * s.b) * vAirCol.a + vAirCol.rgb) * a, a);
}
