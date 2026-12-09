import { describe, expect, it } from '@jest/globals';

import type { AdventureDefinition, ContentPack } from '@/data/model/content';
import {
  adventureById,
  adventureCanStart,
  adventureJournal,
  adventureJournalEntry,
  adventureLocation,
  adventuresByLocation,
  adventuresForLocation,
  authoredAdventures,
} from '@/adventure/selection';
import { initialAdventureState, reduceAdventure, type AdventureState } from '@/adventure/runner';
import { applyAdventureCompletion, emptyProgression, type ProgressionState } from '@/progression';

const PACK: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'selection-test', locale: 'en' },
  skills: [{ id: 'skill-numeracy', key: 'numeracy', name: 'Numeracy' }],
  worlds: [],
  games: [
    { id: 'game-count', kind: 'monster-count', name: 'Counting', skillIds: ['skill-numeracy'] },
  ],
  levels: [
    { id: 'level-1', gameId: 'game-count', order: 1, questionIds: ['q1'] },
    { id: 'level-2', gameId: 'game-count', order: 2, questionIds: ['q2'] },
  ],
  questions: [
    {
      id: 'q1',
      gameId: 'game-count',
      order: 1,
      kind: 'pick-one',
      prompt: 'How many?',
      options: ['three', 'four'],
    },
    {
      id: 'q2',
      gameId: 'game-count',
      order: 2,
      kind: 'pick-one',
      prompt: 'How many more?',
      options: ['five', 'six'],
    },
  ],
  rewards: [{ id: 'reward-badge', kind: 'badge', name: 'Trail Badge' }],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
  locations: [
    { id: 'loc-village', name: 'Number Village', skillId: 'skill-numeracy' },
    { id: 'loc-forest', name: 'Blueberry Forest', skillId: 'skill-numeracy' },
    { id: 'loc-empty', name: 'Empty Meadow', skillId: 'skill-numeracy' },
  ],
};

const ADVENTURE_A: AdventureDefinition = {
  id: 'adventure-a',
  title: 'The Wobbly Bridge',
  framing: 'Cross the wobbly bridge.',
  stages: [
    { id: 'stage-1', gameId: 'game-count', levelId: 'level-1', title: 'Count the planks' },
    { id: 'stage-2', gameId: 'game-count', levelId: 'level-2', title: 'Sneaky steps' },
  ],
  rewardIds: ['reward-badge'],
  locationId: 'loc-village',
};

const ADVENTURE_B: AdventureDefinition = {
  ...ADVENTURE_A,
  id: 'adventure-b',
  title: 'Follow the Berries',
  stages: [{ id: 'stage-1', gameId: 'game-count', levelId: 'level-1', title: 'Pick berries' }],
  locationId: 'loc-forest',
};

function withAdventures(adventures: AdventureDefinition[]): ContentPack {
  return { ...PACK, adventures };
}

/** Plays every authored stage to a genuine `complete` state, answering each level correctly. */
function playThrough(pack: ContentPack, adventure: AdventureDefinition): AdventureState {
  let state = initialAdventureState(adventure);
  for (let index = 0; index < adventure.stages.length; index++) {
    state =
      index === 0
        ? reduceAdventure(pack, emptyProgression(), adventure, state, {
            type: 'start',
            sessionId: `s${index}`,
            now: index + 1,
          })
        : reduceAdventure(pack, emptyProgression(), adventure, state, {
            type: 'advance',
            sessionId: `s${index}`,
            now: index + 1,
          });
    state = reduceAdventure(pack, emptyProgression(), adventure, state, {
      type: 'begin-questions',
    });
    while (state.phase === 'awaiting-answers' && state.current) {
      const question = state.current.session.questions[state.current.session.currentIndex];
      state = reduceAdventure(pack, emptyProgression(), adventure, state, {
        type: 'submit-answer',
        answer: question?.options?.[0] ?? 'x',
        now: 100 + index,
      });
    }
  }
  state = reduceAdventure(pack, emptyProgression(), adventure, state, { type: 'enter-finale' });
  return reduceAdventure(pack, emptyProgression(), adventure, state, {
    type: 'complete-finale',
    now: 999,
  });
}

describe('adventure selection', () => {
  it('lists authored adventures in authored order, and none when the pack omits them', () => {
    expect(authoredAdventures(PACK)).toEqual([]);
    expect(authoredAdventures(withAdventures([ADVENTURE_B, ADVENTURE_A])).map((a) => a.id)).toEqual(
      ['adventure-b', 'adventure-a'],
    );
  });

  it('looks up an adventure by id and resolves its location', () => {
    const pack = withAdventures([ADVENTURE_A, ADVENTURE_B]);
    expect(adventureById(pack, 'adventure-a')?.title).toBe('The Wobbly Bridge');
    expect(adventureById(pack, 'adventure-nope')).toBeUndefined();
    expect(adventureLocation(pack, ADVENTURE_A)?.name).toBe('Number Village');
    expect(adventureLocation({ ...pack, locations: [] }, ADVENTURE_A)).toBeUndefined();
  });

  it('groups adventures under the locations that host them', () => {
    const pack = withAdventures([ADVENTURE_A, ADVENTURE_B]);
    const grouped = adventuresByLocation(pack);
    expect([...grouped.keys()].sort()).toEqual(['loc-forest', 'loc-village']);
    expect(grouped.get('loc-village')?.map((a) => a.id)).toEqual(['adventure-a']);
    expect(adventuresForLocation(pack, 'loc-empty')).toEqual([]);
  });
});

describe('adventureCanStart', () => {
  it('is true when any stage resolves to a playable level', () => {
    // An empty progression leaves level 1 free, so a stage there makes the adventure startable even
    // though its second stage (level 2, previous not played) is locked.
    expect(adventureCanStart(PACK, emptyProgression(), ADVENTURE_A)).toBe(true);
  });

  it('is false when every stage resolves to an unplayable level', () => {
    const locked: AdventureDefinition = {
      ...ADVENTURE_A,
      stages: [{ id: 'only', gameId: 'game-count', levelId: 'level-2', title: 'Too far ahead' }],
    };
    expect(adventureCanStart(PACK, emptyProgression(), locked)).toBe(false);
  });

  it('keeps a completed adventure startable, because children replay stories', () => {
    const progress = applyAdventureCompletion(
      emptyProgression(),
      'adventure-a',
      ['reward-badge'],
      1,
    );
    expect(adventureCanStart(PACK, progress, ADVENTURE_A)).toBe(true);
  });
});

describe('adventureJournalEntry', () => {
  it('reports a never-opened adventure as not-started with zero stages', () => {
    const entry = adventureJournalEntry(PACK, emptyProgression(), null, ADVENTURE_A);
    expect(entry.status).toBe('not-started');
    expect(entry.startable).toBe(true);
    expect(entry.stagesComplete).toBe(0);
    expect(entry.locationName).toBe('Number Village');
    expect(entry.locationId).toBe('loc-village');
  });

  it('reports a part-played run as in-progress with its completed summaries', () => {
    let run = initialAdventureState(ADVENTURE_A);
    run = reduceAdventure(PACK, emptyProgression(), ADVENTURE_A, run, {
      type: 'start',
      sessionId: 's0',
      now: 1,
    });
    run = reduceAdventure(PACK, emptyProgression(), ADVENTURE_A, run, { type: 'begin-questions' });
    run = reduceAdventure(PACK, emptyProgression(), ADVENTURE_A, run, {
      type: 'submit-answer',
      answer: 'three',
      now: 10,
    });

    const entry = adventureJournalEntry(PACK, emptyProgression(), run, ADVENTURE_A);
    expect(entry.status).toBe('in-progress');
    expect(entry.stagesComplete).toBe(run.stages.length);
    expect(entry.startable).toBe(true);
  });

  it('reports a fully completed adventure as complete even when progress also lists it', () => {
    const run = playThrough(PACK, ADVENTURE_A);
    const progress = applyAdventureCompletion(
      emptyProgression(),
      'adventure-a',
      ['reward-badge'],
      1,
    );
    const entry = adventureJournalEntry(PACK, progress, run, ADVENTURE_A);
    expect(entry.status).toBe('complete');
    expect(entry.stagesComplete).toBe(2);
    expect(entry.startable).toBe(true);
  });

  it('shows a not-startable adventure as such when nothing is playable', () => {
    const locked: AdventureDefinition = {
      ...ADVENTURE_A,
      stages: [{ id: 'only', gameId: 'game-count', levelId: 'level-2', title: 'Too far ahead' }],
    };
    const entry = adventureJournalEntry(PACK, emptyProgression(), null, locked);
    expect(entry.status).toBe('not-started');
    expect(entry.startable).toBe(false);
  });
});

describe('adventureJournal', () => {
  it('maps one entry per authored adventure, tolerating unknown run keys', () => {
    const pack = withAdventures([ADVENTURE_A, ADVENTURE_B]);
    const progress = applyAdventureCompletion(
      emptyProgression(),
      'adventure-a',
      ['reward-badge'],
      1,
    );
    const runs: Record<string, AdventureState> = {
      'adventure-a': playThrough(PACK, ADVENTURE_A),
    };
    const journal = adventureJournal(pack, progress, runs);
    expect(journal.map((entry) => entry.adventure.id)).toEqual(['adventure-a', 'adventure-b']);
    expect(journal[0]?.status).toBe('complete');
    expect(journal[1]?.status).toBe('not-started');
  });

  it('derives journal completion from `completedAdventureIds`, not from the run phase', () => {
    // A run persisted as `complete` is still reported `not-started` until the progression grant
    // exists, because the grant — not the run — is the authoritative idempotency record.
    const runs: Record<string, AdventureState> = {};
    const all: ProgressionState = emptyProgression();
    runs[ADVENTURE_B.id] = playThrough(PACK, ADVENTURE_B);
    const entry = adventureJournalEntry(PACK, all, runs[ADVENTURE_B.id], ADVENTURE_B);
    expect(entry.status).toBe('not-started');
  });
});
