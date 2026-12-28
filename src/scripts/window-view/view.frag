// The view behind the window: a ready picture that moves by a map (which tree, how far it bends, distance).
// u = units of the scene, px = pixels of the pictures; the horizon is y = 358, the eye is 36 m over the ground.
uniform sampler2D little, much; // the view with little and with much mist, square roots of the brightness
uniform sampler2D map;          // r = number of the tree, g = how far it bends, b = distance (a little wider than the tree)
uniform sampler2D depth;        // true distance
uniform sampler2D lamp;         // by what to multiply the view when the lamp is out
uniform sampler2D moon;         // face of the moon, sharp and in two softnesses
uniform sampler2D fog;          // torn patches that repeat without a seam
uniform vec2 size;              // of the pictures and of the canvas
uniform float dark;             // 0..1, how much the lamp is out
uniform float shade;            // 0..1, how much of the moonlight the clouds take

flat in float veil;
out vec4 color;

// The wind now and the way it has made, see wind.glsl
float blow, gone;

// Mist lies on the ground, its top is uneven, the tops of the trees stand out.
// p = metres across, away, over the ground. x = how dense it is here, y = light of the billow
vec2 mistAt(vec3 p, float wind, float lod) {
  // Pressed 2.6 times in height: mist lies in flat rags. Turned a little, so that nothing hangs at one height
  vec2 q = vec2(p.x + wind * gone, 2.6 * p.z) + p.y * vec2(3.1, 1.7);
  float wisps = textureLod(fog, mat2(.0415, .0132, -.0132, .0415) * (q + vec2(.225, -.36) * t) + .37, lod + .7).r - .5;
  float rags = textureLod(fog, mat2(.0160, -.0036, .0036, .0160) * (q + vec2(0, .135) * t) + .05 * wisps, lod).r - .5;
  float top = 12. + 52. * rags + 22. * wisps;
  return vec2(smoothstep(0., 10., top - p.z) * clamp(.75 + 1.6 * wisps, .2, 1.4), wisps + .5 * rags);
}

// How far the tree at u leans now, in pixels: gusts travel over the forest to the left, every tree swings
// in its own rhythm
float lean(vec3 tree, vec2 u, float dist, float scale) {
  if (tree.g <= 0.) return 0.;
  vec2 ground = vec2((u.x - CENTER) / FOCUS * dist, dist);
  float gust = smoothstep(.25, .8, noise(vec2((ground.x + 5. * gone) / 70., ground.y / 90. + t * .02))) * .85 + .15;
  float own = tree.r * 6.2832 * 7., rate = mix(1.03, 1.7, fract(tree.r * 13.7));
  float swing = sin(rate * t + own) + .35 * sin(rate * 1.73 * t + own * 1.9);
  float twig = .16 * sin(4.1 * t + own + u.y * .55 + u.x * .35);
  return -tree.g * tree.g * SWAY * 9. * scale * (.9 + .4 * (blow - 1.)) * gust * (.38 + .46 * swing + twig);
}

// Mist summed along the look, from where it enters the layer to the thing seen. x = how much, y = its light
vec2 mistOnTheWay(vec2 u, float real, float scale) {
  const float TOP = 28.;
  float tau = 0., light = 0., drop = (u.y - HORIZON) / FOCUS;
  if (drop * real > EYE - TOP) {
    // Slices of the air at fixed distances, each 1.17 times farther than the one before; the last one counts
    // only up to the thing seen. Steps that depend on that thing draw light outlines around the trees.
    float from = (EYE - TOP) / drop;
    int first = int(max(floor(log(from / 60.) / .157), 0.));
    for (int i = first; i < first + 17; i++) {
      float start = 60. * exp(.157 * float(i)), middle = start * 1.082;
      if (start >= real) break;
      float part = min(real, start * 1.17) - max(start, from);
      if (part <= 0.) continue;
      vec3 p = vec3((u.x - CENTER) / FOCUS * middle, middle, EYE - drop * middle);
      float wind = mix(MIST_NEAR, MIST_FAR, smoothstep(120., 420., middle));
      vec2 mist = mistAt(p, wind, max(log2(middle / 350. * 2.6667 / scale), 0.));
      mist.x *= part / (1. + middle / 400.);
      light += mist.x * mist.y;
      tau += mist.x;
    }
    light /= max(tau, .01);
    tau *= .042;
  }
  // A little thicker behind the head of the person, for the silhouette
  vec2 bank = (u - vec2(95, 520)) / vec2(75, 62);
  float amount = 1. - exp(-tau * (1. + .3 * exp(-dot(bank, bank))));
  // Far away the rags are too small to be seen: they melt into an even haze
  float away = smoothstep(280., 650., real);
  return vec2(mix(amount, .62 + .22 * amount, away), light * (1. - away));
}

vec3 face(vec2 at, float i) {
  return texture(moon, vec2((at.x + i) / 3., at.y)).rgb;
}

// At the moon the clouds lie a little aslant (see torn). Far from it that would draw them into long scratches:
// there they lie level. Seen along the look, an even side of a cloud would become a straight ray from the moon:
// it is torn. slant = the one of the layer
vec2 level(vec2 p, float slant) {
  float side = p.x - MOON.x, over = max(abs(side) - 25., 0.);
  float tear = noise(vec2((p.x + 5. * T) / 55., p.y / 6.)) + .5 * noise(vec2((p.x + 5. * T) / 25., p.y / 2.6 + 9.)) - .75;
  return vec2(p.x + 46. * tear * over / (over + 30.), p.y - slant * sign(side) * over * over / (over + 30.));
}

// Moon and clouds over the sky c. The thicker the cloud in front of the moon, the softer its edge and the
// paler its seas, and the more of its light spreads around
vec3 moonAndClouds(vec3 c, vec2 u) {
  vec2 q = u - MOON;
  float r = length(q), zone = smoothstep(92., 45., length(q * vec2(.62, 1.35)));

  // Far clouds drown in the haze over the horizon, the dark ones first
  vec2 p = far(u);
  float high = HORIZON - u.y, clear = smoothstep(4., 34., high);
  float h = haze(p) * mix(.5, 1., clear), a = torn(level(p, .14)) * clear, z = scraps(level(p, .08)) * smoothstep(16., 46., high);

  // Low and far to the side the perspective draws them into thin rays: there they melt into the haze
  float rays = 1. - smoothstep(2.6, 5.2, abs(q.x) / max(high, 1.));
  // Under the moon the near ones thin out and leave the look open to the far banks behind them
  float open = rays * mix(1., .4, smoothstep(R + 1., R + 14., u.y - MOON.y));
  a *= open;
  z *= open;

  // Volume: the side turned to the moon is lit, the one behind the thick part is in the shade
  float side = r > 1. ? clamp((torn(level(far(u - q / r * min(r, 2.6)), .14)) * clear * open - a) * .9, -.8, .8) : 0.;
  side *= smoothstep(4., 16., r);

  // Light spread by the cloud: thin cloud flares up, thick cloud puts it out
  float near = exp(-max(r - R, 0.) / 6.), wide = exp(-max(r - R, 0.) / 21.);
  float flare = .46 * near + .26 * wide, live = mix(1.25, .55, smoothstep(.5, 2.6, veil));
  float lit = (h * .55 + a * (1. - .8 * side)) * exp(-.75 * a - 1.1 * z) * flare * live + .10 * z * exp(-z) * flare;
  vec3 back = c * exp(-(.10 * h + .22 * a + .32 * z) * zone) + .012 * a * exp(-.5 * a) * zone;

  // The same clouds on their way from the moon: its light leaves them, they go on as dim grey shapes, a little
  // lit by the snow and the city below, the side turned to the moon the longest
  float gone = 1. - zone;
  float moonlit = exp(-r / 85.);
  vec3 body = vec3(.070, .078, .094) * (1. - .35 * side) + vec3(.10, .108, .12) * moonlit * (1. - .8 * side) * exp(-.5 * a);
  back = mix(back, body, (1. - exp(-.95 * a)) * gone);
  back = mix(back, vec3(.040, .045, .055) + .05 * moonlit, (1. - exp(-1.1 * z)) * gone);

  float soft = 1. - exp(-.75 * mix(h + a + z, veil, .5)), w = mix(.45, 4.2, soft * soft);
  float disc = 1. - smoothstep(R - w, R + w, r);
  vec2 at = clamp(q / R / 3. + .5, .02, .98);
  float n = soft * 2.;
  vec3 surface = n < 1. ? mix(face(at, 0.), face(at, 1.), n) : mix(face(at, 1.), face(at, 2.), n - 1.);

  // Over the disc the light is even and stronger: the moon stays brighter than its halo
  vec3 light = lit * zone * mix(vec3(.93, .98, 1.06), vec3(1.25, 1.22, 1.16), disc);
  c = mix(back, max(surface, back), disc * exp(-.42 * h - .62 * a - .95 * z));
  return c + light * (1. - c);
}

void main() {
  float scale = size.x / VIEW;
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 u = px / scale + vec2(0, 240);
  vec3 tree = texelFetch(map, ivec2(px), 0).rgb;
  float dist = metres(tree.b);

  blow = windNow();
  gone = windWay();

  // Four samples in a row (Catmull-Rom): the picture stays sharp at a shift by a part of a pixel
  float dx = lean(tree, u, dist, scale);
  float x = px.x - dx - .5, f = fract(x);
  vec4 w = vec4(
    f * (-.5 + f * (1. - .5 * f)),
    1. + f * f * (-2.5 + 1.5 * f),
    f * (.5 + f * (2. - 1.5 * f)),
    f * f * (-.5 + .5 * f));
  vec3 a = vec3(0), b = vec3(0);
  for (int i = 0; i < 4; i++) {
    ivec2 p = ivec2(clamp(int(floor(x)) - 1 + i, 0, int(size.x) - 1), int(px.y));
    a += w[i] * texelFetch(little, p, 0).rgb;
    b += w[i] * texelFetch(much, p, 0).rgb;
  }

  vec2 mist = vec2(0);
  if (dist < 9000.) mist = mistOnTheWay(u, metres(texture(depth, vec2(px.x - dx, px.y) / size).r), scale);
  vec3 c = mix(a * a, b * b, mist.x) * (1. + .9 * mist.x * mist.y);

  // A cloud covers the moon: the forest loses a little of its cold light, the warm light of the lamps stays
  if (tree.b < .98) c *= 1. - .35 * shade * clamp((c.b - c.r) / max(c.b, .001) * 3.3, 0., 1.);

  // The part of the view that the lamp lights
  vec2 l = (vec2(px.x - dx, px.y) / scale - vec2(322.5, 187.5)) / vec2(240, 262.5);
  if (dark > 0. && all(greaterThan(l, vec2(0))) && all(lessThan(l, vec2(1))))
    c *= mix(vec3(1), texture(lamp, l).rgb, dark);

  // Open sky; the houses (252 of 255) stand in front of the clouds
  // The wall hides the sky higher than this
  if (tree.b > .995 && u.y > 264.) {
    // The stars are dimmer while it snows. Not the haze at the horizon: it also lies around the far tree tops,
    // where this branch does not come, and a light rim would stand around them
    c = mix(c, min(c, vec3(.11, .12, .14)), .75 * smoothstep(12., 40., HORIZON - u.y));
    c = cloudEdge(farClouds(c, u), u);
    c = moonAndClouds(c, u);
  } else {
    // Falling snow far away is only a veil, a little uneven; the farther, the thicker
    float gusty = .75 + .5 * noise(vec2((u.x + 9. * gone) / 110., u.y / 60. - .05 * t));
    float far = 1. - exp(-min(dist, 5000.) / SNOW_VEIL * gusty);
    c = mix(c, vec3(.105, .115, .135), far);
  }

  color = vec4(calm(c) + (hash(px) - .5) / 255., 1);
}
