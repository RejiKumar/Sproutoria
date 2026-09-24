import { useEffect } from 'react';

import { useAuthStore } from '@/auth/store';
import { bootstrapContent, refreshAppContent } from '@/content/service';
import { loadProgressionForParent } from '@/db/persistence';
import { hydrateProgressStore } from '@/state/progressionStore';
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
    void (async () => {
      const repos = await getRepositories();
      await bootstrapContent(repos);
      if (!uid) {
        return;
      }
      hydrateProgressStore(await loadProgressionForParent(uid));
      void pullAppChildren(uid);
      void refreshAppContent(repos);
    })();
  }, [uid]);
}
