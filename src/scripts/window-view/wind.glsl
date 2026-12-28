// One wind for the trees, the mist and the snow. It blows to the left.
uniform float t;

// Its strength now, 1 on average
float windNow() {
  return 1. + .22 * sin(.31 * t) + .13 * sin(.47 * t + 1.);
}

// The way it has made, in seconds of the mean wind (the integral of its strength)
float windWay() {
  return t - .71 * cos(.31 * t) - .277 * cos(.47 * t + 1.);
}
