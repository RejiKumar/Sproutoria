export const motion = {
  press: {
    scale: 0.97,
    duration: 90,
  },
  transition: {
    duration: 240,
  },
} as const;

export type MotionToken = keyof typeof motion;
