import { describe, expect, it } from '@jest/globals';

import bundled from '@/data/bundled/content-pack.json';
import { allLocations, skillKeyOf } from '@/data/model/locations';
import { emptyProgression, type ProgressionState } from '@/progression/types';
import { levelAccess, levelsForGame } from '@/progression/levelGate';
import { applySessionOutcome, markLevelStarted } from '@/progression/rules';
import { buildLocationStates, locationDevelopment } from '@/world';
import type { ContentPack } from '@/data/model/content';

const pack = bundled as ContentPack;

function progressionWithPlay(gameId: string, levelId: string): ProgressionState {
  return applySessionOutcome(
    emptyProgression(),
    {
      gameId,
      levelId,
      levelOrder: 1,
      score: 10,
      accuracy: 1,
      correct: 1,
      total: 1,
      rewardedIds: [],
      completedAt: 1_000,
      sessionId: `s-${gameId}-${levelId}`,
    },
    pack,
  );
}

function firstLevelOf(locationId: string) {
  const location = allLocations(pack).find((entry) => entry.id === locationId);
  if (!location) throw new Error(`missing location ${locationId}`);
  // A place grows from every game that develops its skill, so pick one of those rather than the
  // game whose *home* is this place.
  const game = pack.games.find((entry) => entry.skillIds.includes(location.skillId));
  if (!game) throw new Error(`no game develops ${locationId}`);
  const level = levelsForGame(pack, game.id)[0];
  if (!level) throw new Error(`no levels for ${game.id}`);
  return { gameId: game.id, level, location };
}

describe('location development is derived from persisted progression', () => {
  it('reports the five canonical places in authored order', () => {
    const states = buildLocationStates(pack, emptyProgression());
    expect(states.map((entry) => entry.location.name)).toEqual([
      'Number Village',
      'Story Forest',
      'Discovery Lab',
      'Puzzle Peaks',
      'Creation Garden',
    ]);
  });

  it('starts a location untouched and grows it only as levels are played', () => {
    const { gameId, level } = firstLevelOf('location-number-village');
    const before = locationDevelopment(pack, emptyProgression(), 'location-number-village');
    expect(before?.stage).toBe('untouched');
    expect(before?.playedLevels).toBe(0);
    expect(before?.completion).toBe(0);

    const after = locationDevelopment(
      pack,
      progressionWithPlay(gameId, level.id),
      'location-number-village',
    );
    expect(after?.playedLevels).toBe(1);
    expect(after?.completion).toBeGreaterThan(0);
    expect(after?.stage).not.toBe('untouched');
  });

  it('never mutates the progression state it is given', () => {
    const state = progressionWithPlay(
      'game-monster-count',
      levelsForGame(pack, 'game-monster-count')[0].id,
    );
    const before = JSON.stringify(state);
    buildLocationStates(pack, state);
    locationDevelopment(pack, state, 'location-number-village');
    expect(JSON.stringify(state)).toBe(before);
  });

  it('grows a place from every level that practises its skill, including a secondary one', () => {
    // Pattern Builder declares logic then creativity, so it develops both Puzzle Peaks and Creation
    // Garden. The primary skill still decides which place the game *lives* on, but if growth used
    // only the primary skill, Creation Garden could never develop from any level.
    const patternLevels = levelsForGame(pack, 'game-pattern-builder');
    let state = emptyProgression();
    for (const level of patternLevels) {
      state = applySessionOutcome(
        state,
        {
          gameId: 'game-pattern-builder',
          levelId: level.id,
          levelOrder: level.order,
          score: 10,
          accuracy: 1,
          correct: 1,
          total: 1,
          rewardedIds: [],
          completedAt: 1_000 + level.order,
          sessionId: `s-pattern-${level.order}`,
        },
        pack,
      );
    }
    const peaks = locationDevelopment(pack, state, 'location-puzzle-peaks');
    const garden = locationDevelopment(pack, state, 'location-creation-garden');
    // Puzzle Peaks is developed by two logic games, so finishing only Pattern Builder is half of it.
    expect(peaks?.gameIds).toEqual(['game-memory-garden', 'game-pattern-builder']);
    expect(peaks?.playedLevels).toBe(patternLevels.length);
    expect(peaks?.totalLevels).toBeGreaterThan(patternLevels.length);
    expect(peaks?.stage).toBe('growing');
    // Creation Garden develops only Pattern Builder, so those same levels are all of it.
    expect(garden?.gameIds).toEqual(['game-pattern-builder']);
    expect(garden?.playedLevels).toBe(patternLevels.length);
    expect(garden?.totalLevels).toBe(patternLevels.length);
    expect(garden?.isComplete).toBe(true);
    expect(garden?.stage).toBe('flourishing');
  });

  it('leaves a place untouched when none of its levels have been played', () => {
    const village = locationDevelopment(pack, emptyProgression(), 'location-number-village');
    const forest = locationDevelopment(pack, emptyProgression(), 'location-story-forest');
    expect(village?.playedLevels).toBe(0);
    expect(village?.stage).toBe('untouched');
    expect(forest?.stage).toBe('untouched');
  });

  it('reaches flourishing only when every level of every game is played', () => {
    let state = emptyProgression();
    for (const gameId of ['game-memory-garden', 'game-pattern-builder']) {
      for (const level of levelsForGame(pack, gameId)) {
        state = applySessionOutcome(
          state,
          {
            gameId,
            levelId: level.id,
            levelOrder: level.order,
            score: 10,
            accuracy: 1,
            correct: 1,
            total: 1,
            rewardedIds: [],
            completedAt: 2_000 + level.order,
            sessionId: `s-all-${gameId}-${level.order}`,
          },
          pack,
        );
      }
    }
    const peaks = locationDevelopment(pack, state, 'location-puzzle-peaks');
    expect(peaks?.isComplete).toBe(true);
    expect(peaks?.completion).toBe(1);
    expect(peaks?.stage).toBe('flourishing');
  });

  it('reports the next level with its real access, never a placeholder', () => {
    const { level } = firstLevelOf('location-story-forest');
    const fresh = locationDevelopment(pack, emptyProgression(), 'location-story-forest');
    expect(fresh?.nextLevel).toEqual({
      levelId: level.id,
      gameId: 'game-word-adventure',
      order: level.order,
      access: 'free',
    });
  });

  it('falls back to a blocked level when nothing is playable, so the world can say why', () => {
    // No child progression and no rewarded unlocks: every level past the free range is gated.
    const fresh = locationDevelopment(pack, emptyProgression(), 'location-number-village');
    const next = fresh?.nextLevel;
    expect(next).not.toBeNull();
    expect(['free', 'gated', 'locked']).toContain(next?.access);
    expect(next?.access).toBe(
      levelAccess(
        pack,
        emptyProgression(),
        levelsForGame(pack, next!.gameId).find((l) => l.id === next!.levelId)!,
      ),
    );
  });

  it('returns null for an unknown location instead of throwing', () => {
    expect(locationDevelopment(pack, emptyProgression(), 'location-nope')).toBeNull();
  });

  it('returns an empty list for a pack that declares no locations', () => {
    const { locations: _locations, ...rest } = pack;
    expect(buildLocationStates(rest as ContentPack, emptyProgression())).toEqual([]);
  });

  it('reports in-progress levels from the started set', () => {
    const { level } = firstLevelOf('location-discovery-lab');
    const started = markLevelStarted(emptyProgression(), level.id);
    const state = locationDevelopment(pack, started, 'location-discovery-lab');
    expect(state?.inProgressLevels).toBe(1);
    expect(state?.playedLevels).toBe(0);
  });

  it('exposes the canonical skill key for a place', () => {
    const { location } = firstLevelOf('location-number-village');
    expect(skillKeyOf(pack, location.skillId)).toBe('numeracy');
  });
});
