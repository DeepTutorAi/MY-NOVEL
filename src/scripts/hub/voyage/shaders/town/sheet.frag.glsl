// One painted plane: its paint, or the paint of its light where the circuit of that pixel is on.
uniform sampler2D uSheet, uCircuits;
/** Shift to the left in pixels, and 1 for a picture that repeats sideways. */
uniform ivec2 uShift;

void main() {
  ivec2 z = textureSize(uSheet, 0), p = at();
  p.x += uShift.x;
  p.x = uShift.y == 1 ? (p.x % z.x + z.x) % z.x : clamp(p.x, 0, z.x - 1);
  p.y = clamp(p.y, 0, z.y - 1);
  vec4 v = texelFetch(uSheet, p, 0);
  float c = v.g < NONE && texelFetch(uCircuits, ivec2(ix(v.b), 0), 0).r > .5 ? v.g : v.r;
  if (c >= NONE) discard;
  o = vec4(c, 0, 0, 1);
}
