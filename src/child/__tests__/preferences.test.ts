import { describe, expect, it } from '@jest/globals';

import { emptyPreferences, normalizePreferences, selectedWorldFor } from '@/child';
import type { ContentPack } from '@/data/model/content';

const worlds: ContentPack['worlds'] = [
  { id: 'world-meadow', name: 'Meadow' },
  { id: 'world-pond', name: 'Pond' },
];

const pack = { worlds } as Pick<ContentPack, 'worlds'>;

describe('child preferences', () => {
  it('starts empty', () => {
    expect(emptyPreferences()).toEqual({ selectedWorldId: null });
  });

  it('normalizes a stored selection', () => {
    expect(normalizePreferences({ selectedWorldId: 'world-pond' })).toEqual({
      selectedWorldId: 'world-pond',
    });
  });

  it('normalizes missing, malformed, and empty values to safe defaults', () => {
    expect(normalizePreferences(null)).toEqual({ selectedWorldId: null });
    expect(normalizePreferences(undefined)).toEqual({ selectedWorldId: null });
    expect(normalizePreferences('nope')).toEqual({ selectedWorldId: null });
    expect(normalizePreferences({ selectedWorldId: 42 })).toEqual({ selectedWorldId: null });
    expect(normalizePreferences({ selectedWorldId: '' })).toEqual({ selectedWorldId: null });
    expect(normalizePreferences({})).toEqual({ selectedWorldId: null });
  });

  it('normalizes an explicit null selection', () => {
    expect(normalizePreferences({ selectedWorldId: null })).toEqual({ selectedWorldId: null });
  });
});

describe('selectedWorldFor', () => {
  it('returns the preferred world when the id exists', () => {
    expect(selectedWorldFor(pack, { selectedWorldId: 'world-pond' })).toEqual({
      id: 'world-pond',
      name: 'Pond',
    });
  });

  it('falls back to the first world when unset', () => {
    expect(selectedWorldFor(pack, emptyPreferences())).toEqual({
      id: 'world-meadow',
      name: 'Meadow',
    });
  });

  it('falls back to the first world when the id is unknown', () => {
    expect(selectedWorldFor(pack, { selectedWorldId: 'world-mars' })).toEqual({
      id: 'world-meadow',
      name: 'Meadow',
    });
  });

  it('returns null when the pack has no worlds', () => {
    expect(selectedWorldFor({ worlds: [] }, emptyPreferences())).toBeNull();
  });
});
