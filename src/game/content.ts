import type {
  ContentPack,
  GameDefinition,
  LevelDefinition,
  QuestionDefinition,
} from '@/data/model/content';

import { sortByOrder } from '@/game/session';

export function findGame(pack: ContentPack, gameId: string): GameDefinition | undefined {
  return pack.games.find((game) => game.id === gameId);
}

export function levelsForGame(pack: ContentPack, gameId: string): LevelDefinition[] {
  return sortByOrder(pack.levels.filter((level) => level.gameId === gameId));
}

export function firstLevel(pack: ContentPack, gameId: string): LevelDefinition | undefined {
  return levelsForGame(pack, gameId)[0];
}

export function questionsForLevel(pack: ContentPack, level: LevelDefinition): QuestionDefinition[] {
  const byId = new Map(pack.questions.map((question) => [question.id, question]));
  return level.questionIds
    .map((id) => byId.get(id))
    .flatMap((question) => (question ? [question] : []));
}
