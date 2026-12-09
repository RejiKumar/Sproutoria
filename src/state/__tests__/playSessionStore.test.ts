import { describe, expect, it, beforeEach } from '@jest/globals';

import type {
  GameDefinition,
  LevelDefinition,
  QuestionDefinition,
  RewardDefinition,
} from '@/data/model/content';

import { usePlaySessionStore } from '@/state/playSessionStore';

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
  questionIds: ['q1'],
  rewardIds: ['reward-1'],
};
const questions: QuestionDefinition[] = [
  { id: 'q1', gameId: 'game-1', order: 1, kind: 'pick-one', prompt: 'Pick', options: ['a', 'b'] },
];

describe('usePlaySessionStore', () => {
  beforeEach(() => {
    usePlaySessionStore.setState({ session: null });
  });

  it('starts a session and returns it', () => {
    const session = usePlaySessionStore
      .getState()
      .startSession({ game, level, questions, rewards: [reward] });
    expect(usePlaySessionStore.getState().session?.id).toBe(session.id);
    expect(session.state).toBe('active');
  });

  it('submits an answer and advances the session', () => {
    usePlaySessionStore.getState().startSession({ game, level, questions, rewards: [reward] });
    const { evaluation, result } = usePlaySessionStore.getState().submitAnswer('a');
    expect(evaluation.correct).toBe(true);
    expect(result).toBeDefined();
    expect(usePlaySessionStore.getState().session?.state).toBe('complete');
  });

  it('throws when answering without a session', () => {
    expect(() => usePlaySessionStore.getState().submitAnswer('a')).toThrow();
  });

  it('clears the session on done', () => {
    usePlaySessionStore.getState().startSession({ game, level, questions, rewards: [reward] });
    usePlaySessionStore.getState().done();
    expect(usePlaySessionStore.getState().session).toBeNull();
  });

  it('records answer feedback with the answered question id', () => {
    usePlaySessionStore.getState().startSession({ game, level, questions, rewards: [reward] });
    expect(usePlaySessionStore.getState().lastResult).toBeNull();
    usePlaySessionStore.getState().submitAnswer('a');
    expect(usePlaySessionStore.getState().lastResult).toEqual({ correct: true, questionId: 'q1' });
  });

  it('clears answer feedback on start and on done', () => {
    usePlaySessionStore.getState().startSession({ game, level, questions, rewards: [reward] });
    usePlaySessionStore.getState().submitAnswer('a');
    expect(usePlaySessionStore.getState().lastResult).not.toBeNull();
    usePlaySessionStore.getState().done();
    expect(usePlaySessionStore.getState().lastResult).toBeNull();
    usePlaySessionStore.getState().startSession({ game, level, questions, rewards: [reward] });
    expect(usePlaySessionStore.getState().lastResult).toBeNull();
  });
});
