// Far clouds behind the city, seen from the side: rows of banks standing over the horizon, the farther, the lower,
// smaller, slower and paler. They stand lower than the moon and pass under it, only its glare hides them.
// base = height of the flat bottom over the horizon, tall = height of the ridges, cell = their width: units of the scene
// x = how much the row covers, y = light of its folds, z = how near the top edge is
vec3 bank(vec2 u, float base, float tall, float cell, float speed, float seed) {
  float x = u.x + speed * t, h = HORIZON - u.y;
  // Long ridges slowly rise and sink, gaps open between them
  float ridge = noise(vec2(x / cell * .55 + seed, .009 * t)) * .65 + noise(vec2(x / cell * 1.7 + seed, .015 * t + 7.)) * .35;
  float top = base + tall * (1.9 * ridge - .4);
  if (h > top + tall * .9) return vec3(0);
  // Drawn out along the wind and torn by it: round, even folds would look like lumps
  vec2 p = vec2(x / cell * 2., h / cell * 7. + .10 * x / cell) + seed + vec2(0, .012 * t);
  vec2 bend = vec2(noise(p * 1.3 + vec2(.02 * t, 3.)), noise(p * 1.3 + vec2(8., -.015 * t))) - .5;
  p += vec2(.7, .35) * bend;
  float body = fine(p);
  float over = (top - h) / tall + 1.9 * (body - .5);
  float cover = smoothstep(0., .6, over) * smoothstep(-.3, .4, (h - base) / tall + .7 * (body - .5));
  // Lost in the haze at the horizon
  cover *= smoothstep(5., 14., h);
  // Lost in the glare right at the moon
  cover *= smoothstep(R + 1., R + 11., length(u - MOON));
  if (cover <= .003) return vec3(0);
  float fold = body - fine(p + vec2(.12 * clamp((MOON.x - u.x) / 60., -1., 1.), .34));
  return vec3(cover, clamp(fold * 2.6, -1., 1.), 1. - smoothstep(0., .7, over));
}

vec3 farClouds(vec3 c, vec2 u) {
  if (HORIZON - u.y > 75.) return c;
  float moon = exp(-length((u - MOON) * vec2(1, 1.3)) / 75.);
  vec3 rows[3] = vec3[3](
    bank(u, 5., 6., 17., BANK_WIND * .3, 3.),
    bank(u, 11., 9., 29., BANK_WIND * .5, 31.),
    bank(u, 18., 13., 48., BANK_WIND * .8, 57.));
  for (int i = 0; i < 3; i++) {
    vec3 b = rows[i];
    // The haze takes the far rows: they are lighter and flatter
    float haze = 1. - .45 * float(i);
    vec3 body = mix(vec3(.066, .073, .089), vec3(.118, .127, .147), haze);
    body *= 1. + .85 * b.y * (1. - .25 * haze);
    body += vec3(.020, .022, .026) * b.z + vec3(.22, .235, .26) * moon * (.35 + .45 * b.z) * (.6 + .6 * b.y);
    c = mix(c, body, b.x * mix(.95, .8, haze) * BANK_THICK);
  }
  return c;
}
