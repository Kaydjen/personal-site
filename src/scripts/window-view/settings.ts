// Everything that is a matter of taste in the moving view. The shaders get the numbers they need from here.
export const settings = {
  /** Pace of trees, mist and clouds together */
  pace: 0.9,
  /** Moment of the view at which the page opens, s: a cloud is about to cover the moon.
      A change of the clouds or of their pace needs a new moment and new still pictures. */
  start: 405.3,
  /** ms between two frames: slow movement needs no more than 30 a second */
  frameInterval: 30,
  /** ms between two frames of the snow: near flakes are fast and need every frame of a usual screen */
  snowInterval: 12,

  /** How much the trees sway */
  sway: 0.5,
  /** Way of the near and of the far mist, m/s */
  mistNear: 0.85,
  mistFar: 1.3,
  /** Pace of the clouds against the rest */
  cloudPace: 0.68,

  /** How much of the blue of the night stays, 0..1. The light in the room has the same colour: a change needs
      new pictures of the room and new still pictures. Warm lamps and the moon keep theirs. */
  cold: 0.6,

  /** Middle and radius of the moon, in units of the scene */
  moon: { x: 298, y: 320, radius: 7.4 },
  /** The largest part of the moonlight that a cloud takes from the room */
  moonlightLoss: 0.55,

  snow: {
    /** How many: flakes in front of the forest, grain among the trees, grain in the light of the lamps */
    flakes: 1300,
    grain: 3200,
    lampGrain: 640,
    /** Mean speed down and of the wind, m/s; how fast a leaning flake slides to its side, m/s */
    fall: 0.66,
    wind: 0.28,
    glide: 1.1,
    /** Brightness of the flakes */
    light: 0.62,
    /** The snow in the air hides a thing this far away by two thirds, m */
    veil: 30000,
  },
  /** The edge of the snow cloud along the top of the window: wind in its upper and lower layer, km/s, and how
      dense it is, 0..1. All clouds pass about 5 times faster than in life, in the true proportion to each other:
      scraps 0.6 km high in a wind of 14 m/s, torn clouds and the lower layer 1.1 km and 15, the upper layer
      1.6 km and 16, haze 6 km and 24. */
  cloudEdge: { windHigh: 0.091, windLow: 0.083, thick: 1 },

  /** Banks of cloud over the horizon behind the city: way of the nearest row, units of the scene a second (the
      farther ones are slower), and how dense they are, 0..1 */
  farClouds: { wind: 2, thick: 1 },

  /** The road lamp that goes out, s: [shortest, longest] */
  lamp: { firstTime: [14, 20], pause: [60, 120], out: [4, 8] },
} as const;
