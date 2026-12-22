#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 vL; in vec3 vN; flat in vec4 vTint; flat in vec4 vLook; flat in vec2 vHalf; in vec2 vPx; out vec4 oColor;
uniform vec2 uSunAt; uniform float uPart;
uniform sampler2D uBehind, uNoise; uniform sampler2DArray uFigures;
//AIR
//SKY
void main() {
  vec3 tint = vTint.rgb; float shine = vTint.a, unit = uFrame.z; vec3 glow = uGlow.rgb + uLow.rgb * .6;
  if (uPart < .5) {
    float across = 1. - smoothstep(.50, 1., abs(vL.x)), dust = .55 + .9 * texture(uNoise, vPx / unit * vec2(.0011, .0017) + vL.y * .2).r, fall = smoothstep(0., .12, vL.y) * pow(1. - vL.y, 1.7);
    oColor = vec4(tint * (glow + uSunCol.rgb * .5) * across * fall * dust * .30 * shine * (1. - .7 * vLook.w), 0.); return;
  }
  vec2 sunward = (vPx - uSunAt) / uFrame.y; float close = exp(-dot(sunward, sunward) * 4.);
  if (uPart > 1.5) { // light gathered inside the slab leaves through its sides
    float run = .6 + .5 * texture(uNoise, vec2(vL.y * .35, vLook.z * .17)).r; vec3 c = mix(tint, vec3(1.), .22) * (glow + uSunCol.rgb * .55 + uDome.rgb * .9) * (.35 + .8 * close) * run * mix(.8, 1.25, vL.y * .5 + .5) * shine;
    oColor = vec4(c + (glow + uDome.rgb) * smoothstep(.72, .95, abs(vL.x)) * .5, 1.); return;
  }
  vec2 uv = vPx / uFrame.xy; float cs = vLook.y; vec2 in2 = (1. - abs(vL)) * vHalf / unit * vec2(max(abs(cs), .2), 1.); float rim = min(in2.x, in2.y); vec2 dir = in2.x < in2.y ? vec2(sign(vL.x), 0.) : vec2(0., sign(vL.y));
  float bev = smoothstep(7., 0., rim), wave = texture(uNoise, vL * vec2(.10, .22) + vLook.z * .19).r - .5; vec3 N = normalize(vN + vec3(dir.x * bev * .9 * cs, dir.y * bev * .9, 0.) + vec3(wave * .10, wave * .12, 0.));
  // The slab bends what lies behind it, the bevel most.
  vec2 bend = -N.xy * 27. * unit / uFrame.xy; vec3 back = mix(textureLod(uBehind, uv + bend, 0.).rgb, textureLod(uBehind, uv + bend * 1.6, 3.).rgb, mix(.35, .92, vLook.w));
  // Nearly clear at the top, full colour at the foot, deeper where one looks through more glass.
  float down = smoothstep(.95, -1., vL.y + wave * 1.2), deep = (.16 + .95 * down * down + .55 * bev) / max(abs(cs), .5); vec3 through = back * pow(max(tint, .03), vec3(deep)) * 1.04;
  float veil = smoothstep(.35, .62, texture(uNoise, vL * vec2(.20, .34) + vLook.z * .31).g);
  vec3 inner = mix(tint, vec3(1.), .18) * (glow * .55 + uSunCol.rgb * .30 + uDome.rgb * .35) * (.10 + .62 * close) * (.25 + .75 * down) * (.45 + .75 * veil) * shine;
  vec4 fig = texture(uFigures, vec3(vL.x * (cs < 0. ? -.5 : .5) + .5, vL.y * .5 + .5, vLook.z)); vec3 frost = mix(tint, vec3(1.), .55) * (glow * 1.5 + uSunCol.rgb * .8 + uDome.rgb * .8) * (.35 + .65 * close) * shine;
  vec3 c = through + inner; c = mix(c, frost + c * .3, fig.r * .85 * (1. - .6 * vLook.w)) + frost * fig.g * .22;
  c += sky(normalize(vec3(N.x * 1.4, abs(N.y) + .25, .7))) * (.05 + .95 * pow(1. - abs(N.z), 5.)) * 1.6;
  // Polished edges collect the light of the whole slab.
  float lean = max(dot(dir, normalize(uSunAt - vPx)), 0.); c += mix(tint, vec3(1.), .4) * (glow * 1.2 + uSunCol.rgb * .5 + uDome.rgb) * (smoothstep(2.1, .3, rim) * (.30 + 1.3 * lean) + bev * bev * .22 * (.3 + lean)) * shine;
  float whole = clamp(rim * unit + .5, 0., 1.); oColor = vec4(sound(c) * whole, whole);
}
