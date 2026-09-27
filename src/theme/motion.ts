export const motion = {
  press: {
    scale: 0.97,
    duration: 90,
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
    duration: 280,
    fromY: 14,
    fromOpacity: 0,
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
