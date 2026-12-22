#version 300 es
precision highp float;
in float vAcross; flat in vec4 vInk; out vec4 oColor;
//AIR
void main() {
  float w = abs(vInk.a), a = clamp(w * .5 - abs(vAcross) + .5, 0., 1.) * min(w, 1.), n = vAcross / max(w * .5, .5);
  vec3 lit = uDome.rgb * .5 + (uGlow.rgb + uLow.rgb + uSunCol.rgb * .25) * (.25 + .9 * pow(max(-n, 0.), 2.)); oColor = vInk.a < 0. ? vec4(vInk.rgb * a, 0.) : vec4(lit * vInk.rgb * a, a);
}
