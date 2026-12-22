#version 300 es
precision highp float;
layout(location = 0) in vec4 aEnds;  // both ends of a stroke, css pixels, y down
layout(location = 1) in vec4 aHow;   // half its width, strength
uniform vec2 uPage;                  // size of the window in css pixels
out vec2 vP; flat out vec4 vEnds; flat out vec2 vHow;
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1), lo = min(aEnds.xy, aEnds.zw) - aHow.x - 14., hi = max(aEnds.xy, aEnds.zw) + aHow.x + 14.; vP = mix(lo, hi, c); vEnds = aEnds; vHow = aHow.xy; gl_Position = vec4(vP.x / uPage.x * 2. - 1., 1. - vP.y / uPage.y * 2., 0., 1.); }
