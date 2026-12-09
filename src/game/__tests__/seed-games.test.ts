import { describe, expect, it } from '@jest/globals';

import { BundledContentProvider } from '@/data/providers/BundledContentProvider';
import { findGame, firstLevel, questionsForLevel } from '@/game/content';
import { createGameSession, answerCurrentQuestion } from '@/game/session';
import { resolveRewards } from '@/game/rewards';
import type { QuestionDefinition } from '@/data/model/content';

function correctAnswer(question: QuestionDefinition): unknown {
  switch (question.kind) {
    case 'pick-one':
      return question.options?.[0];
    case 'pick-many':
      return question.answers ?? question.options;
    case 'sequence':
      return question.options;
    case 'match':
      return question.options;
    case 'open':
      return 'cloud';
  }
}

describe('seed-games', () => {
  const provider = new BundledContentProvider();
  const pack = provider.getContentPack();

  it('validates and carries the five games', () => {
    expect(provider.validate().ok).toBe(true);
    expect(pack.games.map((game) => game.kind).sort()).toEqual([
      'memory-garden',
      'monster-count',
      'pattern-builder',
      'science-lab',
      'word-adventure',
    ]);
  });

  it.each(pack.games.map((game) => [game.id, game.name] as const))(
    'plays %s start→complete (full correct)',
    (gameId) => {
      const game = findGame(pack, gameId);
      expect(game).toBeDefined();
      const level = firstLevel(pack, gameId);
      expect(level).toBeDefined();

      const questions = questionsForLevel(pack, level!);
      expect(questions.length).toBeGreaterThan(0);
      const rewards = resolveRewards(level!, pack);
      expect(rewards.length).toBeGreaterThan(0);

      let session = createGameSession({ game: game!, level: level!, questions, rewards });
      for (const question of questions) {
        expect(session.state).toBe('active');
        const result = answerCurrentQuestion(session, correctAnswer(question), 1000);
        session = result.session;
        expect(session.attempts.at(-1)?.evaluation.correct).toBe(true);
      }

      expect(session.state).toBe('complete');
      expect(session.attempts).toHaveLength(questions.length);
      expect(session.score).toBe(questions.length * 100);
      expect(session.accuracy).toBe(1);
      expect(session.rewarded.map((reward) => reward.id)).toEqual(level!.rewardIds);
    },
  );

  it('records an incorrect pick-one answer with reduced score but completes the game', () => {
    const game = findGame(pack, 'game-monster-count');
    const level = firstLevel(pack, 'game-monster-count');
    const questions = questionsForLevel(pack, level!);

    let session = createGameSession({
      game: game!,
      level: level!,
      questions,
      rewards: resolveRewards(level!, pack),
    });

    const firstWrong = answerCurrentQuestion(session, 'wrong-answer', 1000);
    expect(firstWrong.evaluation.correct).toBe(false);
    session = firstWrong.session;
    expect(session.score).toBe(0);
    expect(session.accuracy).toBe(0);

    for (const question of questions.slice(1)) {
      session = answerCurrentQuestion(session, correctAnswer(question), 1000).session;
    }
    expect(session.state).toBe('complete');
    expect(session.score).toBe((questions.length - 1) * 100);
    expect(session.accuracy).toBe((questions.length - 1) / questions.length);
  });
});
