import type { AchievementDefinition, ContentPack } from '@/data/model/content';

import { hasPlayedGame, totalPlays } from '@/progression/types';
import type { ProgressionState } from '@/progression/types';

export function achievementsEarned(
  pack: ContentPack,
  state: ProgressionState,
): AchievementDefinition[] {
  return pack.achievements.filter((achievement) => {
    switch (achievement.key) {
      case 'first-play':
        return totalPlays(state) >= 1;
      case 'first-reward':
        return state.collectedRewardIds.length >= 1;
      case 'star-perfect':
        return Object.values(state.games).some((game) =>
          Object.values(game.levels).some((level) => level.bestStars === 3),
        );
      case 'explorer':
        return pack.games.every((game) => hasPlayedGame(state, game.id));
      default:
        return false;
    }
  });
}
