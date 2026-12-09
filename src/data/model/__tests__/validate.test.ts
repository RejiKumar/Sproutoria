import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import { validateContentPack } from '@/data/model/validate';

function basePack(): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '0.0.0', packName: 'test', locale: 'en' },
    skills: [],
    worlds: [],
    games: [],
    levels: [],
    questions: [],
    rewards: [],
    characters: [],
    items: [],
    achievements: [],
    assets: [],
  };
}

describe('validateContentPack', () => {
  it('accepts an empty, well-formed pack', () => {
    expect(validateContentPack(basePack())).toEqual({ ok: true, errors: [] });
  });

  it('accepts boolean premium flags on games and characters', () => {
    const pack = basePack();
    pack.games = [
      { id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [], premium: true },
    ];
    pack.characters = [{ id: 'char-1', name: 'Sproot', emblem: '🌱', premium: false }];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects a non-boolean premium flag on a game', () => {
    const pack = basePack();
    pack.games = [
      {
        id: 'game-1',
        kind: 'monster-count',
        name: 'Counting',
        skillIds: [],
        premium: 'yes' as unknown as boolean,
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'games.game-1.premium')).toBe(true);
    }
  });

  it('rejects a non-boolean premium flag on a character', () => {
    const pack = basePack();
    pack.characters = [
      { id: 'char-1', name: 'Sproot', emblem: '🌱', premium: 1 as unknown as boolean },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'characters.char-1.premium')).toBe(true);
    }
  });

  it('rejects non-object input', () => {
    const result = validateContentPack(null);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].path).toBe('pack');
    }
  });

  it('rejects an unsupported schema version', () => {
    const pack = basePack();
    pack.meta.schemaVersion = 99;
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'meta.schemaVersion')).toBe(true);
    }
  });

  it('rejects a missing meta', () => {
    const pack = basePack() as unknown as Record<string, unknown>;
    delete pack.meta;
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'meta')).toBe(true);
    }
  });

  it('rejects a missing version field', () => {
    const pack = basePack();
    delete (pack.meta as unknown as Record<string, unknown>).version;
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'meta.version')).toBe(true);
    }
  });

  it('rejects a duplicate id within a collection', () => {
    const pack = basePack();
    pack.skills = [
      { id: 'skill-1', key: 'numeracy', name: 'A' },
      { id: 'skill-1', key: 'reading', name: 'B' },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(
        result.errors.some(
          (e) => e.message.includes('Duplicate id') && e.path === 'skills.skill-1',
        ),
      ).toBe(true);
    }
  });

  it('rejects a duplicate id across collections', () => {
    const pack = basePack();
    pack.skills = [{ id: 'shared-id', key: 'numeracy', name: 'A' }];
    pack.games = [{ id: 'shared-id', kind: 'monster-count', name: 'G', skillIds: [] }];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
  });

  it('rejects a game referencing an unknown skill', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'G', skillIds: ['skill-missing'] }];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'games.game-1.skillIds')).toBe(true);
    }
  });

  it('rejects a level referencing an unknown game', () => {
    const pack = basePack();
    pack.levels = [{ id: 'level-1', gameId: 'game-missing', order: 1, questionIds: [] }];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'levels.level-1.gameId')).toBe(true);
    }
  });

  it('rejects a level referencing an unknown question', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'G', skillIds: [] }];
    pack.questions = [{ id: 'q-1', gameId: 'game-1', order: 1, kind: 'open', prompt: 'Go' }];
    pack.levels = [
      { id: 'level-1', gameId: 'game-1', order: 1, questionIds: ['q-1', 'q-missing'] },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.message.includes('unknown question q-missing'))).toBe(
        true,
      );
    }
  });

  it('rejects a question referencing an unknown game or level', () => {
    const pack = basePack();
    pack.questions = [
      { id: 'q-1', gameId: 'game-1', order: 1, kind: 'open', prompt: 'Go' },
      {
        id: 'q-2',
        gameId: 'game-1',
        levelId: 'level-missing',
        order: 2,
        kind: 'open',
        prompt: 'Go',
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'questions.q-1.gameId')).toBe(true);
      expect(result.errors.some((e) => e.path === 'questions.q-2.levelId')).toBe(true);
    }
  });

  it('rejects a pick-one question without options', () => {
    const pack = basePack();
    pack.questions = [{ id: 'q-1', gameId: 'game-1', order: 1, kind: 'pick-one', prompt: 'Pick' }];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'questions.q-1.options')).toBe(true);
    }
  });

  it('accepts a pick-one question with options', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'G', skillIds: [] }];
    pack.questions = [
      {
        id: 'q-1',
        gameId: 'game-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Pick',
        options: ['a', 'b'],
      },
    ];
    expect(validateContentPack(pack).ok).toBe(true);
  });

  it('rejects a level referencing an unknown reward', () => {
    const pack = basePack();
    pack.rewards = [{ id: 'reward-1', kind: 'badge', name: 'Sticker' }];
    pack.levels = [
      {
        id: 'level-1',
        gameId: 'game-1',
        order: 1,
        questionIds: [],
        rewardIds: ['reward-1', 'reward-missing'],
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'levels.level-1.rewardIds')).toBe(true);
    }
  });

  it('accepts a level whose rewards exist', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'G', skillIds: [] }];
    pack.rewards = [{ id: 'reward-1', kind: 'badge', name: 'Sticker' }];
    pack.levels = [
      { id: 'level-1', gameId: 'game-1', order: 1, questionIds: [], rewardIds: ['reward-1'] },
    ];
    expect(validateContentPack(pack).ok).toBe(true);
  });

  it('rejects an item referencing an unknown world', () => {
    const pack = basePack();
    pack.items = [{ id: 'item-1', worldId: 'world-missing', kind: 'plant', name: 'Seedling' }];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items.item-1.worldId')).toBe(true);
    }
  });

  it('rejects an item referencing an unknown reward', () => {
    const pack = basePack();
    pack.worlds = [{ id: 'world-1', name: 'Grove' }];
    pack.items = [
      {
        id: 'item-1',
        worldId: 'world-1',
        kind: 'plant',
        name: 'Seedling',
        unlockRewardId: 'reward-missing',
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items.item-1.unlockRewardId')).toBe(true);
    }
  });

  it('accepts an item whose unlock reward exists', () => {
    const pack = basePack();
    pack.worlds = [{ id: 'world-1', name: 'Grove' }];
    pack.rewards = [{ id: 'reward-1', kind: 'badge', name: 'Buddy' }];
    pack.items = [
      {
        id: 'item-1',
        worldId: 'world-1',
        kind: 'plant',
        name: 'Seedling',
        zone: 'meadow',
        emblem: 'S',
        unlockRewardId: 'reward-1',
      },
    ];
    expect(validateContentPack(pack).ok).toBe(true);
  });

  it('rejects an item zone or emblem that is present but empty', () => {
    const pack = basePack();
    pack.worlds = [{ id: 'world-1', name: 'Grove' }];
    pack.items = [
      { id: 'item-1', worldId: 'world-1', kind: 'plant', name: 'A', zone: '' },
      { id: 'item-2', worldId: 'world-1', kind: 'plant', name: 'B', emblem: '' },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items.item-1.zone')).toBe(true);
      expect(result.errors.some((e) => e.path === 'items.item-2.emblem')).toBe(true);
    }
  });

  it('rejects an asset without a path', () => {
    const pack = basePack();
    pack.assets = [{ id: 'asset-1', kind: 'image', path: '' }];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'assets.asset-1.path')).toBe(true);
    }
  });

  it('accepts a question visual that references a declared asset', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }];
    pack.levels = [];
    pack.assets = [{ id: 'asset-berries', kind: 'image', path: 'assets/questions/berries-3.png' }];
    pack.questions = [
      {
        id: 'question-1',
        gameId: 'game-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Count them.',
        options: ['three', 'two'],
        visual: { assetId: 'asset-berries' },
      },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('accepts a question visual emoji fallback', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }];
    pack.questions = [
      {
        id: 'question-1',
        gameId: 'game-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which?',
        options: ['a', 'b'],
        visual: { emoji: '🐱' },
      },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects a question visual referencing an unknown asset', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }];
    pack.assets = [{ id: 'asset-berries', kind: 'image', path: 'x.png' }];
    pack.questions = [
      {
        id: 'question-1',
        gameId: 'game-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Count them.',
        options: ['three', 'two'],
        visual: { assetId: 'asset-missing' },
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'questions.question-1.visual.assetId')).toBe(
        true,
      );
    }
  });

  it('rejects a malformed question visual', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }];
    pack.questions = [
      {
        id: 'question-1',
        gameId: 'game-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which?',
        options: ['a', 'b'],
        visual: '🍓' as unknown as Pick<never, never>,
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'questions.question-1.visual')).toBe(true);
    }
  });

  it('accepts a question with a hint', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }];
    pack.questions = [
      {
        id: 'question-1',
        gameId: 'game-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which?',
        options: ['a', 'b'],
        hint: 'Say the pattern out loud.',
      },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects a question with an empty hint', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }];
    pack.questions = [
      {
        id: 'question-1',
        gameId: 'game-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which?',
        options: ['a', 'b'],
        hint: '   ',
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'questions.question-1.hint')).toBe(true);
    }
  });

  it('accepts authored skill DNA, sub-skills, explanations, and misconception tags', () => {
    const pack = basePack();
    pack.skills = [
      {
        id: 'skill-1',
        key: 'numeracy',
        name: 'Numeracy',
        dna: {
          subskills: ['counting', 'comparing'],
          misconceptionTags: ['off-by-one', 'counted-twice'],
        },
      },
    ];
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: ['skill-1'] }];
    pack.levels = [
      {
        id: 'level-1',
        gameId: 'game-1',
        order: 1,
        questionIds: ['question-1'],
        subskill: 'counting',
      },
    ];
    pack.questions = [
      {
        id: 'question-1',
        gameId: 'game-1',
        levelId: 'level-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which?',
        options: ['a', 'b'],
        explanation: 'The last number you counted is the answer.',
        misconceptionTags: ['off-by-one'],
      },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects a malformed skill dna', () => {
    const pack = basePack();
    pack.skills = [
      {
        id: 'skill-1',
        key: 'numeracy',
        name: 'Numeracy',
        dna: 'dna',
      },
    ] as unknown as typeof pack.skills;
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'skills.skill-1.dna')).toBe(true);
    }
  });

  it('rejects duplicate or blank members in a dna word list', () => {
    const pack = basePack();
    pack.skills = [
      {
        id: 'skill-1',
        key: 'numeracy',
        name: 'Numeracy',
        dna: {
          subskills: ['counting', 'counting', ''],
          misconceptionTags: ['tag'],
        },
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'skills.skill-1.dna.subskills')).toBe(true);
    }
  });

  it('rejects a level whose sub-skill no game skill authors', () => {
    const pack = basePack();
    pack.skills = [
      { id: 'skill-1', key: 'numeracy', name: 'Numeracy', dna: { subskills: ['counting'] } },
    ];
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: ['skill-1'] }];
    pack.levels = [
      { id: 'level-1', gameId: 'game-1', order: 1, questionIds: [], subskill: 'nostalgia' },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'levels.level-1.subskill')).toBe(true);
    }
  });

  it('rejects a question misconception tag that no game skill authors', () => {
    const pack = basePack();
    pack.skills = [
      {
        id: 'skill-1',
        key: 'numeracy',
        name: 'Numeracy',
        dna: { misconceptionTags: ['off-by-one'] },
      },
    ];
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: ['skill-1'] }];
    pack.questions = [
      {
        id: 'question-1',
        gameId: 'game-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which?',
        options: ['a', 'b'],
        misconceptionTags: ['double-forehead'],
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'questions.question-1.misconceptionTags')).toBe(
        true,
      );
    }
  });

  it('rejects a question with an empty explanation', () => {
    const pack = basePack();
    pack.games = [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }];
    pack.questions = [
      {
        id: 'question-1',
        gameId: 'game-1',
        order: 1,
        kind: 'pick-one',
        prompt: 'Which?',
        options: ['a', 'b'],
        explanation: '   ',
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'questions.question-1.explanation')).toBe(true);
    }
  });

  it('accepts a child quest that lists real rewards', () => {
    const pack = basePack();
    pack.rewards = [{ id: 'reward-1', kind: 'badge', name: 'Star' }];
    pack.quests = [
      {
        id: 'quest-1',
        title: 'Read to a grown-up',
        task: 'Read a book out loud for five whole minutes.',
        rewardIds: ['reward-1'],
        scope: 'child',
      },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects a quest with no title, no task, or no real rewards', () => {
    const pack = basePack();
    pack.quests = [
      { id: 'quest-1', title: '', task: 'Do it.', rewardIds: ['reward-missing'] },
      { id: 'quest-2', title: 'Tidy up', task: '', rewardIds: [] },
      {
        id: 'quest-3',
        title: 'Tidy up',
        task: 'Tidy your corner.',
        rewardIds: 'reward-1' as never,
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'quests.quest-1.title')).toBe(true);
      expect(result.errors.some((e) => e.path === 'quests.quest-1.rewardIds')).toBe(true);
      expect(result.errors.some((e) => e.path === 'quests.quest-2.task')).toBe(true);
      expect(result.errors.some((e) => e.path === 'quests.quest-2.rewardIds')).toBe(true);
      expect(result.errors.some((e) => e.path === 'quests.quest-3.rewardIds')).toBe(true);
    }
  });

  it('rejects a quest scope outside the closed child/family vocabulary', () => {
    const pack = basePack();
    pack.rewards = [{ id: 'reward-1', kind: 'badge', name: 'Star' }];
    pack.quests = [
      {
        id: 'quest-1',
        title: 'Share a game',
        task: 'Play with a friend.',
        rewardIds: ['reward-1'],
        scope: 'solo' as never,
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'quests.quest-1.scope')).toBe(true);
    }
  });

  it('rejects an unsafe quest at authoring time, with the review field path', () => {
    const pack = basePack();
    pack.rewards = [{ id: 'reward-1', kind: 'badge', name: 'Star' }];
    pack.quests = [
      {
        id: 'quest-1',
        title: 'Open an account',
        task: 'Visit https://example.com and subscribe for a gift.',
        rewardIds: ['reward-1'],
      },
    ];
    const result = validateContentPack(pack);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      // The title is benign; the task carries both a URL and a monetization word.
      expect(result.errors.some((e) => e.path === 'quests.quest-1.task')).toBe(true);
    }
  });
});

describe('pick-many answers', () => {
  function withQuestion(extra: Record<string, unknown>) {
    const pack = basePack();
    pack.games = [{ id: 'g', kind: 'science-lab', name: 'Lab', skillIds: [] }];
    pack.questions = [
      {
        id: 'q-1',
        gameId: 'g',
        order: 1,
        kind: 'pick-many',
        prompt: 'Pick all the living things.',
        options: ['tree', 'rock', 'bird'],
        ...extra,
      } as never,
    ];
    return pack;
  }

  it('accepts a correct subset of the options', () => {
    expect(validateContentPack(withQuestion({ answers: ['tree', 'bird'] })).ok).toBe(true);
  });

  it('rejects answers that are not options, are empty, or sit on another kind', () => {
    expect(validateContentPack(withQuestion({ answers: ['cloud'] })).ok).toBe(false);
    expect(validateContentPack(withQuestion({ answers: [] })).ok).toBe(false);
    expect(validateContentPack(withQuestion({ kind: 'pick-one', answers: ['tree'] })).ok).toBe(
      false,
    );
  });
});
