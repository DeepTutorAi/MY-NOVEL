// What the candles do to the air and the walls, on a small map of the screen.
in vec2 vUv;
out vec4 oColor;
uniform vec4 uLamp[28];     // page x and y, power, how much of it burns now
uniform int uCount;
uniform int uStrip;         // lamps from this one on belong to a strip: its picture already holds their light
void main() {
  vec2 page = vec2((vUv.x - 0.5) * uView.x, uView.z + (1.0 - vUv.y) * uView.y);
  float wall = 0.0, side = 0.0, halo = 0.0, all = 1e-6, burning = 0.0;
  for (int i = 0; i < uCount; i++) {
    vec2 d = uLamp[i].xy - page;
    float r2 = dot(d, d), r = sqrt(r2);
    float light = uLamp[i].z * uLamp[i].w;
    float near = i < uStrip ? 1.0 : 0.30;
    float w = near * light * (1700.0 / (r2 + 2600.0) + 8200.0 / (r2 + 25000.0)) * smoothstep(620.0, 240.0, r);
    wall += w;
    side += w * d.x / (r + 40.0);
    halo += light * (0.20 * exp(-pow(r / 19.0, 1.1)) + (i < uStrip ? 0.030 : 0.052) * exp(-r / 96.0));
    if (i >= uStrip) {
      float share = uLamp[i].z / (r2 + 4200.0);
      all += share;
      burning += share * uLamp[i].w;
    }
  }
  oColor = vec4(wall, side, all > 2e-6 ? burning / all : 1.0, halo);
}
