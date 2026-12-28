// Everything that is a matter of taste in the moving view. The shaders get the numbers they need from here.
export const settings = {
  /** Pace of trees, mist and clouds together */
  pace: 0.9,
  /** Moment of the view at which the page opens, s: a cloud is about to cover the moon.
      A change of the clouds or of their pace needs a new moment and new still pictures. */
  start: 405.3,
  /** ms between two frames: slow movement needs no more than 30 a second */
  frameInterval: 30,

  /** How much the trees sway */
  sway: 0.5,
  /** Way of the near and of the far mist, m/s */
  mistNear: 0.85,
  mistFar: 1.3,
  /** Pace of the clouds against the rest */
  cloudPace: 0.68,

  /** Middle and radius of the moon, in units of the scene */
  moon: { x: 298, y: 320, radius: 7.4 },
  /** The largest part of the moonlight that a cloud takes from the room */
  moonlightLoss: 0.55,

  /** The road lamp that goes out, s: [shortest, longest] */
  lamp: { firstTime: [14, 20], pause: [60, 120], out: [4, 8] },
} as const;
