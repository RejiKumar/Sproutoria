export const motion = {
  press: {
    scale: 0.94,
    duration: 70,
    /** Springy release: overshoots past 1.0 before settling. */
    popDamping: 9,
    popStiffness: 320,
    popMass: 0.6,
    popVelocity: 1.4,
  },
  transition: {
    duration: 240,
  },
  idle: {
    floatDuration: 1600,
    floatDistance: 8,
  },
  ease: {
    standard: 'standard',
    emphasize: 'emphasize',
    soft: 'soft',
  },
  reveal: {
    duration: 160,
    fromY: 6,
    /** No fade on tap-through: content is always fully opaque. */
    fromOpacity: 1,
  },
  celebrate: {
    duration: 240,
    overshoot: 1.15,
    opacityDuration: 160,
  },
  feedback: {
    correct: {
      duration: 180,
      overshoot: 1.1,
    },
    incorrect: {
      duration: 220,
      shakeAmplitude: 7,
    },
  },
  burst: {
    particleCount: 16,
    particleDuration: 900,
    rise: 170,
  },
  ring: {
    duration: 900,
  },
  glow: {
    pulseDuration: 2600,
  },
  star: {
    popDelay: 140,
  },
} as const;

export type MotionToken = keyof typeof motion;
export type EaseToken = (typeof motion.ease)[keyof typeof motion.ease];
