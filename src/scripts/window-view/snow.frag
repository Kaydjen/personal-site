// One flake: an uneven clump, every one of its own form, pressed and leaning by its tilt.
in vec4 tint;
flat in vec4 look;
flat in vec3 lobes;
out vec4 color;

void main() {
  vec2 p = (gl_PointCoord - .5) * look.w;
  p = vec2(look.x * p.x + look.y * p.y, look.x * p.y - look.y * p.x);
  p.y /= look.z;
  float a = atan(p.y, p.x);
  float edge = .84 + .13 * sin(2. * a + lobes.x) + .11 * sin(3. * a + lobes.y) + .07 * sin(5. * a + lobes.z);
  float r = length(p) / edge;
  color = tint * smoothstep(1.35, .2, r);
}
