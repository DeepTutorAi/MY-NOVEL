uniform mat4 uView;
uniform vec4 uCard;      // left, bottom, width, height in eye space
uniform float uDepth;
uniform mat3 uBasis;
uniform vec2 uSwing;
out vec3 vAt;
out vec2 vUv;
void main() {
  vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 p = uCard.xy + vUv * uCard.zw + uSwing;
  vAt = uEye + uBasis * vec3(p, uDepth);
  gl_Position = uView * vec4(vAt, 1.0);
}
