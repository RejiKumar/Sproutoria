export interface OnboardingStep {
  id: string;
  glyph: string;
  title: string;
  /** What Sprout says; also read aloud. */
  message: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  {
    id: 'meet',
    glyph: '🌱',
    title: 'Hi, I am Sprout!',
    message: "Hi, I'm Sprout! I'm so happy you're here. Let's learn and explore together.",
  },
  {
    id: 'play',
    glyph: '🎮',
    title: 'Play and learn',
    message: 'Tap a glowing spot on the map to play a game. Every game helps your brain grow!',
  },
  {
    id: 'grow',
    glyph: '🌻',
    title: 'Watch it grow',
    message:
      'Earn stars and rewards to grow your world. Play a little every day to keep your streak!',
  },
  {
    id: 'sound',
    glyph: '🔊',
    title: 'I can read to you',
    message: 'Tap the speaker button any time and I will read the question out loud.',
  },
] as const;

export function isLastStep(index: number): boolean {
  return index >= ONBOARDING_STEPS.length - 1;
}
