// Clouds: how thick they are at a point of the scene. clouds.ts counts the same for the light in the room:
// a change here must be repeated there.
uniform float t;
#define T (t * CLOUD_PACE)

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3. - 2. * f);
  return mix(
    mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
    f.y);
}

float fbm(vec2 p) {
  return .57 * noise(p) + .28 * noise(p * 2.1 + 17.) + .15 * noise(p * 4.3 + 31.);
}

float fine(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 6; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.0, -1.0, 1.6) * p + 7.3;
    a *= .52;
  }
  return v;
}

// The clouds are a ceiling that goes away to the horizon (y = 358): lower in the sky they are smaller,
// flatter and slower. At the height of the moon nothing changes.
vec2 far(vec2 u) {
  float k = max(358. - u.y, 3.) / (358. - MOON.y);
  return vec2(MOON.x + (u.x - MOON.x) / k, MOON.y - (358. - MOON.y) * log(k));
}

// High haze, almost still
float haze(vec2 u) {
  return .10 + .55 * smoothstep(.36, .80, fbm(vec2((u.x + 1.1 * T) / 46., (u.y + .10 * u.x) / 15. + T * .006)));
}

float torn(vec2 u) {
  vec2 k = vec2((u.x + 4.2 * T) / 21., (u.y + .14 * u.x) / 9.);
  vec2 bend = vec2(
    noise(k * 1.7 + vec2(-.05 * T, .03 * T)),
    noise(k * 1.7 + vec2(5.2, 1.3 - .04 * T))) - .5;
  float big = noise(k * vec2(.42, .38) + vec2(40., .015 * T));
  float s = fine(k + .55 * bend) + .55 * (big - .5);
  return 2.6 * pow(smoothstep(.44, 1.02, s), 1.35);
}

// Dark scraps nearer to us, the fastest
float scraps(vec2 u) {
  vec2 k = vec2((u.x + 7.5 * T) / 17., (u.y + .08 * u.x) / 6.5 + 60.);
  float s = fine(k + .5 * (noise(k * 2. + .06 * T) - .5)) + .75 * (noise(k * vec2(.30, .35) + 9.) - .5);
  return 1.2 * pow(smoothstep(.64, 1.12, s), 1.2);
}
