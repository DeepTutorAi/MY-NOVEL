// Everything that moves: flat boxes, figures and things from the two sheets, small fires.
uniform sampler2D uPeople, uProps;
uniform float uDark[32];
uniform vec4 uFlame;
in vec2 vAt;
flat in vec4 vInk;
flat in vec2 vSpan;

void main() {
  int mode = int(vInk.x + .5);
  ivec2 q = ivec2(vAt);
  float c;
  if (mode < 32) {
    c = px(mode);
    if (vInk.w > .5 && ((int(gl_FragCoord.x) + int(gl_FragCoord.y)) & 1) == 0) discard;
  } else if (mode < 34) {
    int option = int(vInk.w + .5);
    if ((option & 1) == 1) q.x = int(vSpan.x) - 1 - q.x;
    q += ivec2(vInk.yz + .5);
    c = mode == 32 ? texelFetch(uPeople, q, 0).r : texelFetch(uProps, q, 0).r;
    if (c >= NONE) discard;
    for (int i = option >> 1; i > 0; i--) c = uDark[ix(c)];
  } else if (mode >= 64) {
    // a ray: from the middle of the box along vInk.y, vInk.z its widths (start * 64 + end), vInk.w length, thin when negative
    vec2 d = floor(vAt) + .5 - vSpan * .5, way = vec2(cos(vInk.y), sin(vInk.y));
    float along = dot(d, way), size = abs(vInk.w), t = along / size;
    float half_ = .5 * mix(floor(vInk.z / 64.), mod(vInk.z, 64.), t);
    if (along < 0. || t > 1. || abs(dot(d, vec2(-way.y, way.x))) > half_) discard;
    ivec2 g = ivec2(gl_FragCoord.xy);
    if (vInk.w < 0. && (((g.x + g.y) & 1) == 0 || (t > .5 && ((g.x >> 1) + (g.y >> 1)) % 2 == 0))) discard;
    c = px(mode - 64);
  } else {
    // a flame: vInk.y is its seed, vInk.z its strength
    float s = 18. / (vSpan.x * .5);
    vec2 r = vec2((floor(vAt.x) + .5 - vSpan.x * .5) * s, (vSpan.y - floor(vAt.y) - .5) * s);
    float X = r.x / 14.5, tick = floor(uT * 9.) / 9.;
    float heat = (1. - X * X * (1. + .02 * r.y)) * 1.25 - r.y * .042 / vInk.z;
    heat += (vn(vec2(r.x * .16 + vInk.y * 7., r.y * .1 - tick * 2.6)) - .5) * 1.15 + (vn(vec2(r.x * .36 + vInk.y * 3., r.y * .22 - tick * 4.4)) - .5) * .5;
    if (heat < .22) discard;
    c = heat > .98 ? uFlame.x : heat > .66 ? uFlame.y : heat > .4 ? uFlame.z : uFlame.w;
  }
  o = vec4(c, 0, 0, 1);
}
