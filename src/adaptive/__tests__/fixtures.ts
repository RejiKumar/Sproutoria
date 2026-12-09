import type { ContentPack } from '@/data/model/content';

/**
 * A rich pack for the learning-engine tests: numeracy authors DNA (counting/comparing sub-skills,
 * off-by-one/counted-twice misconception tags), logic authors no DNA, `plus-level-11` sits past the
 * free range so access gating is observable, and the questions mix tagged, explained, and plain
 * content.
 */
export function buildLearningPack(): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '0.0.0', packName: 'test', locale: 'en' },
    skills: [
      {
        id: 'skill-numeracy',
        key: 'numeracy',
        name: 'Numeracy',
        dna: {
          subskills: ['counting', 'comparing'],
          misconceptionTags: ['off-by-one', 'counted-twice'],
        },
      },
      { id: 'skill-logic', key: 'logic', name: 'Logic' },
    ],
    worlds: [],
    games: [
      { id: 'game-count', kind: 'monster-count', name: 'Counting', skillIds: ['skill-numeracy'] },
      { id: 'game-plus', kind: 'monster-count', name: 'Adding', skillIds: ['skill-numeracy'] },
      { id: 'game-pattern', kind: 'pattern-builder', name: 'Patterns', skillIds: ['skill-logic'] },
    ],
    levels: [
      {
        id: 'count-level-1',
        gameId: 'game-count',
        order: 1,
        questionIds: ['cq-1', 'cq-2'],
        subskill: 'counting',
      },
      {
        id: 'count-level-2',
        gameId: 'game-count',
        order: 2,
        questionIds: ['cq-3'],
        subskill: 'counting',
      },
      { id: 'count-level-3', gameId: 'game-count', order: 3, questionIds: ['cq-4'] },
      {
        id: 'count-level-4',
        gameId: 'game-count',
        order: 4,
        questionIds: ['cc-1'],
        subskill: 'comparing',
      },
      { id: 'plus-level-10', gameId: 'game-plus', order: 10, questionIds: ['pq-10'] },
      { id: 'plus-level-11', gameId: 'game-plus', order: 11, questionIds: ['pq-5'] },
      { id: 'pattern-level-1', gameId: 'game-pattern', order: 1, questionIds: ['pp-1'] },
    ],
    questions: [
      {
        id: 'cq-1',
        gameId: 'game-count',
        levelId: 'count-level-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Count the berries.',
        options: ['three', 'two', 'four'],
        explanation: 'The last number you counted is the answer.',
        misconceptionTags: ['off-by-one'],
      },
      {
        id: 'cq-2',
        gameId: 'game-count',
        levelId: 'count-level-1',
        order: 2,
        kind: 'pick-one',
        prompt: 'Count the stars.',
        options: ['3', '2', '1'],
        misconceptionTags: ['counted-twice'],
      },
      {
        id: 'cq-3',
        gameId: 'game-count',
        levelId: 'count-level-2',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which number comes just after four?',
        options: ['5', '3', '6'],
      },
      {
        id: 'cq-4',
        gameId: 'game-count',
        levelId: 'count-level-3',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which number is the biggest?',
        options: ['5', '2', '4'],
        misconceptionTags: ['off-by-one'],
      },
      {
        id: 'cc-1',
        gameId: 'game-count',
        levelId: 'count-level-4',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which number is the smallest?',
        options: ['1', '3', '5'],
      },
      {
        id: 'pq-10',
        gameId: 'game-plus',
        levelId: 'plus-level-10',
        order: 1,
        kind: 'pick-one',
        prompt: 'A tiny monster has 3 horns.',
        options: ['3', '2', '4'],
      },
      {
        id: 'pq-5',
        gameId: 'game-plus',
        levelId: 'plus-level-11',
        order: 1,
        kind: 'pick-one',
        prompt: 'A monster has 2 horns and grows 1 more.',
        options: ['3', '2', '4'],
        misconceptionTags: ['counted-twice'],
      },
      {
        id: 'pp-1',
        gameId: 'game-pattern',
        levelId: 'pattern-level-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'The pattern goes circle, square, circle.',
        options: ['square', 'circle', 'triangle'],
        explanation: 'After a circle the square comes next.',
      },
    ],
    rewards: [],
    characters: [],
    items: [],
    achievements: [],
    assets: [],
  };
}
