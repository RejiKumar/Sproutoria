export type DayPart = 'morning' | 'afternoon' | 'evening';

export function dayPartFor(hour: number): DayPart {
  if (hour < 12) {
    return 'morning';
  }
  return hour < 18 ? 'afternoon' : 'evening';
}

export interface GreetingInput {
  nickname?: string | null;
  hour: number;
  totalStars: number;
  gamesPlayed: number;
}

const GREETING_OPENERS: Record<DayPart, string> = {
  morning: 'Good morning',
  afternoon: 'Good afternoon',
  evening: 'Good evening',
};

/** Sprout's greeting on the world screen. Deterministic: same input, same words. */
export function greetingFor({ nickname, hour, totalStars, gamesPlayed }: GreetingInput): string {
  const name = nickname?.trim();
  const opener = `${GREETING_OPENERS[dayPartFor(hour)]}${name ? `, ${name}` : ''}!`;
  if (gamesPlayed === 0) {
    return `${opener} I'm Sprout. Tap a glowing spot to start our first adventure!`;
  }
  if (totalStars > 0) {
    return `${opener} You have ${totalStars} ${totalStars === 1 ? 'star' : 'stars'}. Ready to grow some more?`;
  }
  return `${opener} Ready to keep exploring?`;
}

const WRONG_LINES = [
  "That's okay, mistakes help us grow! Try again.",
  'Almost! Take a look again, I know you can do it.',
  'Good try! Peek at the hint if you like.',
] as const;

function seed(id: string): number {
  return Array.from(id).reduce((total, char) => total + char.charCodeAt(0), 0);
}

/** Encouragement after a wrong answer; varies by question id but never by chance. */
export function encouragementFor(questionId: string): string {
  return WRONG_LINES[seed(questionId) % WRONG_LINES.length];
}
