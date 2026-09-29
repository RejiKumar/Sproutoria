import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAuthStore } from '@/auth/store';
import { bootstrapContent, refreshAppContent } from '@/content/service';
import { loadCreationsForParent } from '@/creation/persistence';
import { hydrateCreationStore } from '@/creation/store';
import type { Repositories } from '@/db';
import { loadAdventureRunsForParent } from '@/adventure/storePersistence';
import { loadProgressionForParent } from '@/db/persistence';
import { hydrateProgressStore } from '@/state/progressionStore';
import { hydrateAdventureStore } from '@/state/adventureStore';
import { loadQuestRecordsForParent } from '@/quest/persistence';
import { hydrateQuestStore } from '@/quest/store';
import { getRepositories, pullAppChildren } from '@/sync/runtime';

/**
 * Local-first boot seam, mounted once in the root layout. Opens + migrates
 * SQLite, replays a cached content pack (if any is strictly newer than the
 * bundled one) into the content store, replays local progression into the
 * transient store, and (when signed in) reconciles children and the content
 * update channel from the cloud in the background. Never blocks startup on the
 * network.
 */
export function useLocalFirstBootstrap(): void {
  const uid = useAuthStore((state) => (state.status === 'signedIn' ? state.uid : null));
  useEffect(() => {
    let active = true;
    let refreshInFlight = false;
    const reposPromise = getRepositories();

    function maybeRefreshContent(repos: Repositories, currentUid: string | null): void {
      if (!currentUid || refreshInFlight || !active) {
        return;
      }
      refreshInFlight = true;
      void refreshAppContent(repos).finally(() => {
        if (active) {
          refreshInFlight = false;
        }
      });
    }

    void (async () => {
      const repos = await reposPromise;
      if (!active) return;
      await bootstrapContent(repos);
      if (!active) return;
      if (!uid) {
        hydrateProgressStore({});
        return;
      }
      hydrateProgressStore(await loadProgressionForParent(uid));
      if (!active) return;
      hydrateAdventureStore(await loadAdventureRunsForParent(uid));
      if (!active) return;
      hydrateCreationStore(await loadCreationsForParent(uid));
      if (!active) return;
      hydrateQuestStore(await loadQuestRecordsForParent(uid));
      if (!active) return;
      void pullAppChildren(uid);
      maybeRefreshContent(repos, uid);
    })();

    // Foreground resumes (warm opens) re-check the remote content channel so
    // published question packs surface without an app restart.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !active) {
        return;
      }
      void reposPromise.then((repos) => maybeRefreshContent(repos, uid)).catch(() => undefined);
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, [uid]);
}
