export interface CelebrationPlan {
  burst: boolean;
  gameName: string;
  score: number;
  accuracyPercent: number;
  rewardedNames: string[];
  starCount: number;
}

export interface CelebrationInput {
  gameName: string;
  score: number;
  accuracy: number;
  rewarded: readonly { name: string }[];
  reduceMotion: boolean;
}

function starCountFor(accuracy: number): number {
  if (accuracy >= 0.9) {
    return 3;
  }
  if (accuracy >= 0.6) {
    return 2;
  }
  if (accuracy > 0) {
    return 1;
  }
  return 0;
}

/**
 * Pure derivation of what a session-completion celebration should show.
 * Reduce Motion removes the burst but keeps the informative static summary.
 */
export function buildCelebrationPlan(input: CelebrationInput): CelebrationPlan {
  const rewardedNames = input.rewarded.map((reward) => reward.name);
  return {
    burst: !input.reduceMotion && rewardedNames.length > 0,
    gameName: input.gameName,
    score: input.score,
    accuracyPercent: Math.round(input.accuracy * 100),
    rewardedNames,
    starCount: starCountFor(input.accuracy),
  };
}
