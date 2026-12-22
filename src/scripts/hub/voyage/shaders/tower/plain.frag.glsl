#version 300 es
precision highp float;
out vec4 oColor;
//AIR
//SKY
//PLAIN
void main() { vec4 c = plainAt(gl_FragCoord.xy); if (c.a < .003) discard; oColor = vec4(sound(c.rgb) * c.a, c.a); }
