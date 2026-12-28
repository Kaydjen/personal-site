// One triangle over the whole canvas.
// veil: how thick the clouds are over the whole disc of the moon, the same for every pixel
flat out float veil;

void main() {
  veil = 0.;
  for (int i = 0; i < 7; i++) {
    float a = float(i) * 1.0472;
    vec2 p = far(MOON + (i < 6 ? .62 * R * vec2(cos(a), sin(a)) : vec2(0)));
    veil += (haze(p) + torn(p) + .8 * scraps(p)) / 7.;
  }
  gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0, 1);
}
