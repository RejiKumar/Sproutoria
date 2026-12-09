import { describe, expect, it } from '@jest/globals';

import type {
  ContentPack,
  GameDefinition,
  LevelDefinition,
  QuestionDefinition,
  RewardDefinition,
} from '@/data/model/content';

import {
  createGameSession,
  answerCurrentQuestion,
  getActiveQuestion,
  isSessionComplete,
} from '@/game/session';
import { resolveRewards } from '@/game/rewards';

const game: GameDefinition = {
  id: 'game-1',
  kind: 'monster-count',
  name: 'Counting',
  skillIds: [],
};
const reward: RewardDefinition = { id: 'reward-1', kind: 'badge', name: 'Sticker' };
const level: LevelDefinition = {
  id: 'level-1',
  gameId: 'game-1',
  order: 1,
  questionIds: ['q1', 'q2'],
  rewardIds: ['reward-1'],
};
const questions: QuestionDefinition[] = [
  {
    id: 'q1',
    gameId: 'game-1',
    order: 1,
    kind: 'pick-one',
    prompt: 'One?',
    options: ['apple', 'banana'],
  },
  { id: 'q2', gameId: 'game-1', order: 2, kind: 'pick-one', prompt: 'Two?', options: ['a', 'b'] },
];
const pack: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'p', locale: 'en' },
  skills: [],
  worlds: [],
  games: [game],
  levels: [level],
  questions,
  rewards: [reward],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
};

describe('createGameSession', () => {
  it('starts active on the first question', () => {
    const session = createGameSession({ game, level, questions, rewards: [reward] }, 1000);
    expect(session.state).toBe('active');
    expect(session.currentIndex).toBe(0);
    expect(session.questions.map((q) => q.id)).toEqual(['q1', 'q2']);
  });

  it('plays questions in order', () => {
    const shuffled = createGameSession(
      { game, level, questions: [questions[1], questions[0]], rewards: [reward] },
      1000,
    );
    expect(shuffled.questions.map((q) => q.id)).toEqual(['q1', 'q2']);
  });

  it('completes immediately when a level has no questions', () => {
    const empty = createGameSession({ game, level, questions: [], rewards: [] }, 1000);
    expect(empty.state).toBe('complete');
    expect(empty.attempts).toHaveLength(0);
    expect(empty.rewarded).toEqual([]);
  });
});

describe('answerCurrentQuestion', () => {
  it('records a correct answer and advances', () => {
    const session = createGameSession({ game, level, questions, rewards: [reward] }, 1000);
    const result = answerCurrentQuestion(session, 'apple', 2000);
    expect(result.evaluation).toEqual({ correct: true });
    expect(result.session.state).toBe('active');
    expect(result.session.currentIndex).toBe(1);
    expect(result.session.attempts).toHaveLength(1);
    expect(result.result).toBeUndefined();
    expect(getActiveQuestion(result.session)?.id).toBe('q2');
  });

  it('records an incorrect answer without crashing', () => {
    const session = createGameSession({ game, level, questions, rewards: [reward] }, 1000);
    const result = answerCurrentQuestion(session, 'wrong', 2000);
    expect(result.evaluation).toEqual({ correct: false });
    expect(result.session.currentIndex).toBe(1);
    expect(result.session.score).toBe(0);
  });

  it('completes with a result on the final question', () => {
    const one: QuestionDefinition[] = [questions[0]];
    const session = createGameSession({ game, level, questions: one, rewards: [reward] }, 1000);
    const result = answerCurrentQuestion(session, 'apple', 2000);
    expect(result.session.state).toBe('complete');
    expect(isSessionComplete(result.session)).toBe(true);
    expect(result.result).toBeDefined();
    expect(result.result?.score).toBe(100);
    expect(result.result?.accuracy).toBe(1);
    expect(result.result?.rewarded).toEqual([reward]);
  });

  it('awards half credit for correct overtime answers', () => {
    const one: QuestionDefinition[] = [questions[0]];
    const session = createGameSession({ game, level, questions: one, rewards: [reward] }, 1000);
    const result = answerCurrentQuestion(session, 'apple', 1000 + 31 * 1000);
    expect(result.session.attempts[0].overtime).toBe(true);
    expect(result.result?.score).toBe(50);
  });

  it('throws when no question is active', () => {
    const session = createGameSession({ game, level, questions: [], rewards: [] }, 1000);
    expect(() => answerCurrentQuestion(session, 'anything', 2000)).toThrow();
  });

  it('keeps sessions independent', () => {
    const first = createGameSession({ game, level, questions, rewards: [reward] }, 1000);
    const second = createGameSession({ game, level, questions, rewards: [reward] }, 1000);
    expect(first.id).not.toBe(second.id);
  });
});

describe('resolveRewards end-to-end via pack', () => {
  it('returns declared rewards, empty when none declared', () => {
    const noRewardLevel: LevelDefinition = { id: 'l', gameId: 'game-1', order: 1, questionIds: [] };
    expect(resolveRewards(level, pack)).toEqual([reward]);
    expect(resolveRewards(noRewardLevel, pack)).toEqual([]);
  });
});
