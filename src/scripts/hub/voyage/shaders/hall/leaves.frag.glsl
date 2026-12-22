in vec3 vUv;
in vec2 vLeaf;
in float vShade;
flat in vec4 vBend;
flat in vec4 vTone;
out vec4 oColor;
uniform sampler2DArray uColour;
uniform sampler2D uLamps;
uniform vec2 uPixel;
uniform vec3 uMoon;
uniform vec3 uCandle;
void main() {
  vec4 a = texture(uColour, vUv);
  vec3 paper = a.rgb * a.rgb * 2.5;
  float lamp = texture(uLamps, gl_FragCoord.xy * uPixel).r;
  // Thin paper lets some of the light behind it through.
  vec3 c = paper * (uMoon * 0.20 + uCandle * (0.05 + min(lamp, 1.1) * 0.75)) * vShade * vTone.y;
  float solid = vTone.z;
  if (vBend.w > 0.0) {
    // It burns away from one corner into sparks: a glowing rim, then nothing.
    float left = noise(vLeaf * 7.0 + vTone.w * 31.0) * 0.55 + dot(vLeaf, vec2(0.25, 0.75)) * 0.75 - vBend.w * 1.45;
    if (left < 0.0) discard;
    c = mix(vec3(1.0, 0.62, 0.22) * 2.6, c, smoothstep(0.0, 0.10, left)) * mix(0.35, 1.0, smoothstep(0.03, 0.22, left));
  }
  vec2 rim = min(vLeaf, 1.0 - vLeaf);
  solid *= smoothstep(0.0, 0.012, min(rim.x, rim.y));
  oColor = vec4(c * solid, solid);
}
