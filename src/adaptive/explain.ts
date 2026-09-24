import type { LevelRecommendation } from '@/adaptive/recommend';

export function explainRecommendation(recommendation: LevelRecommendation): string {
  const order = recommendation.level.order;
  switch (recommendation.reason) {
    case 'first':
      return `Start at level ${order}.`;
    case 'next':
      return `Try level ${order}.`;
    case 'practice':
      return `Great practice on level ${order}.`;
    case 'review':
      return `Warm up on level ${order}.`;
  }
}
