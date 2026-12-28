// Falling snow, one point for a flake. Its place is counted from the time alone, nothing is remembered.
// Three kinds: turning flakes in front of the forest, fine grain among the trees, grain in the light of the lamps.
uniform vec2 size;
uniform float dark;       // 0..1, how much the blinking lamp is out
uniform float shade;      // 0..1, how much of the moonlight the clouds take
uniform sampler2D depth;  // true distance of the view

out vec4 tint;
flat out vec4 look;       // cos and sin of the tilt, how thin it is seen, points in one radius
flat out vec3 lobes;

// Lamps of the road that are seen: place in the scene, distance. The first one blinks
const vec3 LAMPS[4] = vec3[4](
  vec3(429.7, 536.6, 181.4), vec3(400., 587., 144.2), vec3(357.2, 502.6, 220.5), vec3(382.3, 478.1, 261.5));

vec4 random(int flake, int salt) {
  uvec4 v = uvec4(flake, salt, flake ^ 7919, salt + 31) * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v ^= v >> 16u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return vec4(v >> 8u) / 16777216.;
}

void main() {
  vec4 a = random(gl_VertexID, 1), b = random(gl_VertexID, 2), c = random(gl_VertexID, 3);
  int lamp = gl_VertexID - FLAKES - GRAIN;
  bool near = gl_VertexID < FLAKES;

  float dist = near ? pow(mix(pow(7.5, 1.7), pow(42., 1.7), a.x), 1. / 1.7) : sqrt(mix(8000., 90000., a.x));
  // The box in which the flake falls round and round, in units of the scene
  vec4 box = vec4(-20, 230, 700, 480);
  if (lamp >= 0) {
    vec3 l = LAMPS[lamp % 4];
    dist = l.z;
    box = vec4(-5.5, -2.5, 11, 9) * FOCUS / dist + vec4(l.xy, 0, 0);
  }
  float perMetre = FOCUS / dist;

  // Few large clumps, many small flakes; the large ones fall faster and turn less
  float big = pow(a.y, 2.2);
  float swing = mix(1., .4, big) * mix(.55, 1.05, a.z);
  vec2 rate = mix(3.1, 1.3, sqrt(big)) * mix(.75, 1.3, a.w) * vec2(1, .47);
  vec2 turn = rate * t + 6.2832 * b.xy;

  // The tilt decides the way: a flake leaning to the left slides to the left, one lying flat falls slower.
  // slid and fallen are integrals of that, in metres
  float tilt = swing * dot(vec2(.62, .38), sin(turn));
  float slid = -SNOW_GLIDE * swing * dot(vec2(.62, .38) / rate, cos(turn));
  float speed = SNOW_FALL * mix(.72, 1.35, big) * mix(.85, 1.15, b.z);
  float fallen = speed * (t - .3 * swing * sin(2. * turn.x) / (2. * rate.x));

  float y = b.w * box.w + fallen * perMetre;
  float round = floor(y / box.w);
  float from = random(gl_VertexID, 4 + int(round)).x;
  float x = from * box.z + (slid - SNOW_WIND * mix(.8, 1.2, c.x) * windWay()) * perMetre;
  vec2 u = box.xy + vec2(mod(x, box.z), y - round * box.w);

  float scale = size.x / VIEW;
  float across = mix(.009, .030, big) * perMetre * scale;
  // Too small to be a flake: a soft dot, the weaker the smaller it is
  float drawn = max(across, 2.);
  gl_PointSize = drawn * 1.5 + 1.;

  // Lying flat it is seen from the side, thin and dim; turned to us, wide and bright
  float face = abs(sin(turn.y * 1.3 + 6.2832 * c.y));
  float light = mix(.5, 1., face) * mix(.75, 1.2, c.z) * SNOW_LIGHT * (1. - .9 * shade);
  // The moon stands behind the snow: a flake is lit through, the brighter the nearer to the moon it is seen.
  // Over the forest it shows on the dark; over the sky and the haze of the city, as light as itself, it is almost lost
  float seen = metres(textureLod(depth, (u - vec2(0, 240)) / vec2(660, 450), 0.).r);
  vec2 toMoon = (u - MOON) / vec2(75, 60);
  light *= mix(1., .32, smoothstep(700., 3000., seen)) + .5 * exp(-dot(toMoon, toMoon));
  vec3 colour = vec3(.60, .68, .80);

  // In the small picture the same dot covers more of the view
  float finer = pow(min(scale / 2.667, 1.), 1.5);

  if (near) light *= mix(1., .6, smoothstep(8., 42., dist)) * mix(.55, 1., smoothstep(.5, 2.5, across));
  else {
    // Trees nearer than the flake hide it
    if (seen < dist * .98) light = 0.;
    // Over the sky it would look like stars
    light *= smoothstep(330., 390., u.y) * .5 * mix(1., .45, smoothstep(90., 300., dist)) * finer;
  }
  if (lamp >= 0) {
    // Under the arm of the post it is the brightest
    vec2 off = (u - LAMPS[lamp % 4].xy) / perMetre;
    float r2 = dot(off, off) + 1.2;
    light = light == 0. ? 0. : mix(.5, 1., face) * min(3.4 / r2, 1.) * smoothstep(6., 3.5, length(off)) * exp(-dist / 330.) * finer;
    light *= lamp % 4 == 0 ? 1. - dark : 1.;
    colour = vec3(1., .84, .62);
  }

  tint = vec4(calm(colour), 1) * min(light, 1.);
  look = vec4(cos(tilt), sin(tilt), mix(.5, 1., face), 2. * gl_PointSize / drawn);
  lobes = 6.2832 * vec3(c.w, a.z, b.x) + vec3(.25 * turn.y, 0, 0);
  gl_Position = light > .004 ? vec4(u.x / VIEW * 2. - 1., 1. - (u.y - 240.) / 450. * 2., 0, 1) : vec4(2, 2, 2, 1);
}
