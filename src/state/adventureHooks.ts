import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { adventureById, adventureJournal } from '@/adventure/selection';
import type { AdventureJournalEntry } from '@/adventure/selection';
import { restoreAdventure } from '@/adventure/persistence';
import { initialAdventureState, type AdventureState } from '@/adventure/runner';
import { useContentPack } from '@/data';
import { useActiveChild } from '@/parents';
import { selectPersistedRun, useAdventureStore } from '@/state/adventureStore';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';

/**
 * The restored live run for one adventure. All reads funnelled through this hook take exactly the
 * same `restoreAdventure(pack, progress, adventure, snapshot)` path a cold restart takes, so the
 * screen, the journal, and the boot seam can never disagree about what is in flight.
 */
export function useAdventureRun(childId: string | null, adventureId: string) {
  const contentPack = useContentPack();
  const progress = useProgressionStore(useShallow((state) => selectChildProgress(state, childId)));
  const persisted = useAdventureStore(
    useShallow((state) => selectPersistedRun(state, childId, adventureId)),
  );
  const dispatch = useAdventureStore((state) => state.dispatch);

  const adventure = contentPack.data ? adventureById(contentPack.data, adventureId) : undefined;

  const run = useMemo<AdventureState | null>(() => {
    if (!childId || !contentPack.data || !adventure) {
      return null;
    }
    if (persisted === undefined) {
      return initialAdventureState(adventure);
    }
    return restoreAdventure(contentPack.data, progress, adventure, persisted);
  }, [childId, contentPack.data, progress, adventure, persisted]);

  return {
    contentPack,
    adventure,
    run,
    progress,
    dispatch,
  };
}

/** The journal for every authored adventure, for the currently active child. */
export function useAdventureJournal(): AdventureJournalEntry[] {
  const { activeChildId } = useActiveChild();
  const contentPack = useContentPack();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const childRuns = useAdventureStore(
    useShallow((state) => (activeChildId ? (state.runsByChild[activeChildId] ?? {}) : {})),
  );

  return useMemo(() => {
    if (!contentPack.data) {
      return [];
    }
    const restored: Record<string, AdventureState | null> = {};
    for (const [adventureId, persisted] of Object.entries(childRuns)) {
      const adventure = adventureById(contentPack.data, adventureId);
      restored[adventureId] = adventure
        ? restoreAdventure(contentPack.data, progress, adventure, persisted)
        : null;
    }
    return adventureJournal(contentPack.data, progress, restored);
  }, [contentPack.data, progress, childRuns]);
}
