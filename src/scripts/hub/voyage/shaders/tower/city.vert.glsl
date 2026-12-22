#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;   // metres; way round the plan
layout(location = 1) in vec2 aTier;  // foot and top of the tier, quarter metres
layout(location = 2) in vec4 aNor;   // normal; 0 wall, 1 roof, 2 crown, 3 mast
layout(location = 3) in uint aTower;
uniform float uMirror;               // 1, or -1 for the view in the water
uniform sampler2D uTowers;           // seed, style, width of a window, window column that faces the reader
uniform sampler2D uShades;           // a row for each stop of the sun: height below which it does not reach
out vec3 vPos; out vec3 vNor; out float vRound; out float vShade; flat out vec4 vTower; flat out vec3 vTier; flat out float vKind;
//AIR
void main() {
  ivec2 id = ivec2(int(aTower), 0); vPos = aPos.xyz; vNor = aNor.xyz; vRound = aPos.w; vTier = vec3(aTier * .25, float(aTower)); vKind = floor(aNor.w * 127. + .5);
  vTower = texelFetch(uTowers, id, 0);
  float row = uZenith.w; int lo = int(row); vShade = mix(texelFetch(uShades, ivec2(id.x, lo), 0).r, texelFetch(uShades, ivec2(id.x, min(lo + 1, textureSize(uShades, 0).y - 1)), 0).r, fract(row));
  float z = -aPos.z; gl_Position = vec4(uProj.x * aPos.x, uProj.y * (aPos.y * uMirror - uSunCol.w) + uProj.z * z, z * 1.0004 - 2. * uProj.w, z);
}
