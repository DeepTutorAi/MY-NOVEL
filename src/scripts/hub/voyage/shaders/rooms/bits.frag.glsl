#version 300 es
precision highp float;
in vec2 vOn;
in vec3 vAt;
flat in vec4 vSelf;
flat in float vFace;
flat in float vLight;
out vec4 oColor;
uniform sampler2D uPieces;   // four cells: petal, maple leaf, dragonfly, crane
uniform vec3 uCandle;
uniform float uTime;

/** The light that finish.frag.glsl turns into this colour of the screen; nothing here but the lanterns shines by itself. */
vec3 lightFor(vec3 shown) {
  vec3 y = pow(clamp(shown, 0.0, 0.905), vec3(2.2)), a = 2.43 * y - 2.51, b = 0.59 * y - 0.03;
  return (-b - sqrt(max(b * b - 0.56 * a * y, 0.0))) / (2.04 * a);
}

vec4 lantern(vec2 p) {
  float flame = (0.92 + 0.08 * sin(uTime * 5.0 + vSelf.z * 40.0)) * vLight, soft = max(0.03, 1.5 * length(fwidth(p)));
  float body, rib, wood;
  if (vSelf.w > 0.45) {
    float r = length(p * vec2(1.0, 0.92));
    body = smoothstep(0.84 + soft, 0.84 - soft, r);
    rib = smoothstep(0.36, 0.48, abs(fract(p.y * 5.2 + 0.12 * p.x * p.x) - 0.5)) * 0.8;
    wood = smoothstep(0.24 + soft, 0.24 - soft, abs(p.x)) * smoothstep(0.06 + soft, 0.06 - soft, abs(abs(p.y) - 0.86));
  } else {
    vec2 d = abs(p) - vec2(0.52, 0.80);
    body = smoothstep(soft, -soft, max(d.x, d.y));
    rib = max(smoothstep(0.05, 0.02, abs(abs(p.x) - 0.49)), max(smoothstep(0.03, 0.012, abs(p.x)), smoothstep(0.03, 0.012, abs(abs(p.y) - 0.27))));
    wood = smoothstep(soft, -soft, max(abs(p.x) - 0.58, abs(abs(p.y) - 0.80) - 0.045));
  }
  vec2 from = p + vec2(0.0, 0.18);
  float heart = exp(-dot(from, from) * 1.25);
  vec3 paper = lightFor(mix(vec3(0.90, 0.34, 0.12), vec3(0.905, 0.76, 0.46), heart)) * (0.95 + 1.25 * heart) * flame * (1.0 - 0.5 * rib);
  vec3 c = mix(paper, vec3(0.010, 0.004, 0.003), wood);
  float cover = max(body, wood), air = exp(-dot(p, p) * 0.62) * 0.30 * flame * smoothstep(3.2, 1.6, length(p));
  return vec4(c * cover + vec3(1.0, 0.42, 0.12) * air * (1.0 - cover), cover);
}

void main() {
  int kind = int(vSelf.x);
  float alpha = vSelf.y;
  if (kind == 4) {
    oColor = lantern(vOn * 3.2) * alpha;
    return;
  }
  vec3 to = uCandle - vAt, warm = vec3(1.0, 0.70, 0.40) * 0.55 / (dot(to, to) + 0.45);
  if (kind == 3) {
    float soft = smoothstep(1.0, 0.15, length(vOn)) * 0.9 * alpha;
    oColor = vec4(lightFor(vec3(0.80, 0.90, 1.0) + warm * 0.4) * soft, soft);
    return;
  }
  if (kind == 5) {
    // Gold leaf: it flashes when it turns through the light.
    float shape = step(max(abs(vOn.x), abs(vOn.y) * (1.0 + 0.6 * vSelf.z)), 0.86) * alpha, flash = pow(abs(vFace), 10.0);
    oColor = vec4(vec3(1.0, 0.70, 0.27) * (0.30 + 2.6 * flash) * shape, shape);
    return;
  }
  float cell = kind == 0 ? 0.0 : kind == 2 ? 1.0 : kind == 1 ? 2.0 : 3.0;
  vec4 c = texture(uPieces, vec2((cell + 0.5 + vOn.x * 0.48) / 4.0, 0.5 - vOn.y * 0.48), -0.3);
  vec3 air = kind == 2 ? vec3(1.0, 0.80, 0.62) : kind == 6 ? vec3(0.86, 0.72, 0.76) : vec3(1.02, 0.90, 0.89);
  float side = kind == 6 ? 0.92 : 0.72 + 0.28 * vFace;
  oColor = vec4(lightFor(c.rgb * (air * side + (kind == 6 ? vec3(0.0) : warm))), 1.0) * c.a * alpha;
}
