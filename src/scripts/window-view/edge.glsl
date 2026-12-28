// The far edge of the cloud that the snow falls from. The cloud hangs over the house as a ceiling; in the window
// only its end is seen, along the top: layers that get smaller, flatter and rarer on their way to the moon.
// x = how much it covers, y = how thick it is, z = light of its folds, the sides turned to the moon are lighter
// wind = km/s: a layer passes the faster, the lower it is and the higher over the horizon it is seen
vec3 layer(vec2 u, float height, float wind, vec2 cell, float seed) {
  // The place on the ceiling, km: a row of the picture nearer to the horizon is much farther away
  float away = height * FOCUS / max(HORIZON - u.y, 4.);
  vec2 p = vec2((u.x - CENTER) / FOCUS * away + wind * t, away) / cell + seed;
  // The clouds change as they go: folds roll over, neighbours grow together and part again
  p += .6 * (noise(p * 1.6 + vec2(.02, .035) * t) - .5);
  float body = fine(p), s = body + .4 * (noise(p * .7 + vec2(-.011, .016) * t + 23.) - .5);
  float fold = body - fine(p + vec2(.10 * clamp((MOON.x - u.x) / 60., -1., 1.), .22));
  // Whole at the top of the window, rags lower, nothing at the moon
  float whole = smoothstep(323., 281., u.y + 14. * (noise(vec2(u.x / 60. + seed, .012 * t)) - .5));
  float thick = s - mix(.95, .22, pow(whole, .6));
  return vec3(smoothstep(0., .16, thick), clamp(thick * 1.7, 0., 1.), clamp(fold * 3.2, -1., 1.));
}

vec3 cloudEdge(vec3 c, vec2 u) {
  if (u.y > 330.) return c;
  vec3 high = layer(u, 1.6, EDGE_WIND_HIGH, vec2(2.2, 5.), 11.), low = layer(u, 1.1, EDGE_WIND_LOW, vec2(1.3, 3.), 4.);
  // The moon lights the thin ends that are turned to it, the snow and the city light the rest a little from below
  float moon = exp(-length((u - MOON) * vec2(1, 1.4)) / 60.);
  vec3 grey = vec3(.088, .098, .118), lit = vec3(.25, .265, .29);
  vec3 a = grey * (.95 + .5 * high.z - .25 * high.y) + lit * moon * (1. - high.y) * (.55 + .45 * high.z);
  vec3 b = grey * (.72 + .5 * low.z - .3 * low.y) + lit * moon * (1. - low.y) * (.5 + .5 * low.z);
  c = mix(c, a, high.x * .8 * EDGE_THICK);
  return mix(c, b, low.x * .9 * EDGE_THICK);
}
