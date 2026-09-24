import type { Repositories } from '@/db';
import { bundledContentProvider } from '@/data/providers/BundledContentProvider';
import { contentPackQueryKey } from '@/data/queryKeys';
import { queryClient } from '@/lib/queryClient';

import { createFirestoreContentGateway } from './gateway';
import { validateContentDocument } from './publish';
import { createContentRefresher } from './refresh';
import { useContentStore } from './store';
import { compareContentVersions } from './versions';

export function contentChannel(): string {
  return bundledContentProvider.getContentPack().meta.locale;
}

/**
 * Network-free startup hydration: promote a previously installed remote pack
 * from the SQLite cache when it is still valid and newer than the bundled pack.
 */
export async function bootstrapContent(repos: Repositories): Promise<boolean> {
  const record = await repos.contentPacks.get(contentChannel());
  if (!record) {
    return false;
  }
  try {
    const result = validateContentDocument({
      pack: JSON.parse(record.payloadJson) as unknown,
      checksum: record.checksum,
      publishedAt: record.publishedAt,
    });
    if (!result.ok) {
      return false;
    }
    const servedVersion = useContentStore.getState().pack.meta.version;
    if (compareContentVersions(result.document.pack.meta.version, servedVersion) <= 0) {
      return false;
    }
    useContentStore.getState().installRemotePack(result.document.pack, record.installedAt);
    void queryClient.invalidateQueries({ queryKey: contentPackQueryKey });
    return true;
  } catch {
    return false;
  }
}

/**
 * Signed-in, fire-and-forget refresh of the aggregate content document. The
 * helper never throws; it installs a newer valid pack or stays put silently.
 */
export async function refreshAppContent(repos: Repositories): Promise<boolean> {
  const refresher = createContentRefresher({
    repos,
    gateway: createFirestoreContentGateway(),
    onInstalled: () => {
      void queryClient.invalidateQueries({ queryKey: contentPackQueryKey });
    },
  });
  return refresher.refreshContent(contentChannel());
}
