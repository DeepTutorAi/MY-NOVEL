#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vEnds; flat in vec2 vHow; out vec4 oColor;
// Takes the breath away along a stroke, softly towards its sides.
void main() { vec2 e = vEnds.zw - vEnds.xy; float t = clamp(dot(vP - vEnds.xy, e) / max(dot(e, e), 1e-3), 0., 1.), d = length(vP - vEnds.xy - e * t); oColor = vec4(0., 0., 0., smoothstep(vHow.x + 11., vHow.x * .55, d) * vHow.y); }
