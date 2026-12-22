#version 300 es
precision highp float;
layout(location = 0) in vec4 aBox;   // centre in css pixels, y down, half width, half height
layout(location = 1) in vec4 aTurn;  // sine and cosine of its turn, lean, figure
layout(location = 2) in vec4 aTint;  // colour; how brightly it burns
layout(location = 3) in vec4 aMore;  // thickness, film still on it
uniform float uPart;                 // 0 the light it throws, 1 its face, 2 the polished side that shows
uniform vec2 uSunAt;
out vec2 vL; out vec3 vN; flat out vec4 vTint; flat out vec4 vLook; flat out vec2 vHalf; out vec2 vPx;
//AIR
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., at; vTint = aTint; vLook = vec4(aTurn.xy, aTurn.w, aMore.y); vec4 b = aBox * uFrame.z; b.y = uFrame.y - b.y; vHalf = b.zw; float sn = aTurn.x, cs = aTurn.y, deep = 720. * uFrame.z;
  if (uPart < .5) {
    vec2 away = normalize(b.xy - uSunAt), a = vec2(-away.y, away.x); float wide = abs(a.x) * b.z * max(abs(cs), .15) + abs(a.y) * b.w, s = c.y * .5 + .5;
    at = b.xy + away * 500. * uFrame.z * s + a * c.x * wide * mix(.92, 2.3, s); vL = vec2(c.x, s); vN = vec3(0., 0., 1.);
  } else {
    vec2 e; if (uPart < 1.5) { c *= (b.zw + 1.) / b.zw; e = c.x * b.z * vec2(cs, sn); vL = c; vN = vec3(-sn, 0., cs); }
    else { float g = sn * cs < 0. ? 1. : -1.; e = g * b.z * vec2(cs, sn) + vec2(-sn, cs) * (c.x * .5 + .5) * aMore.x * uFrame.z * sign(cs); vL = c; vN = vec3(g * cs, 0., abs(sn)); }
    at = b.xy + vec2(e.x, c.y * b.w) / (1. + e.y / deep); at.x += c.y * b.w * aTurn.z;
  }
  vPx = at; gl_Position = vec4(at / uFrame.xy * 2. - 1., 0., 1.);
}
