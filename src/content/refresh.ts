import type { Repositories } from '@/db';
import type { ContentPack } from '@/data/model/content';
import { reportConnectivityFailure, reportConnectivitySuccess } from '@/parents/connectivity';

import type { ContentGateway } from './gateway';
import { useContentStore } from './store';
import { compareContentVersions } from './versions';

export interface ContentRefresher {
  refreshContent(channel: string): Promise<boolean>;
}

export interface CreateContentRefresherOptions {
  repos: Repositories;
  gateway: ContentGateway;
  onInstalled?: (pack: ContentPack) => void;
}

export function createContentRefresher({
  repos,
  gateway,
  onInstalled,
}: CreateContentRefresherOptions): ContentRefresher {
  return {
    async refreshContent(channel) {
      const at = Date.now();
      try {
        const document = await gateway.readContentDocument(channel);
        reportConnectivitySuccess();
        if (!document) {
          useContentStore.getState().setLastChecked(at);
          return false;
        }
        const servedVersion = useContentStore.getState().pack.meta.version;
        if (compareContentVersions(document.pack.meta.version, servedVersion) <= 0) {
          useContentStore.getState().setLastChecked(at);
          return false;
        }
        await repos.contentPacks.put({
          channel,
          version: document.pack.meta.version,
          checksum: document.checksum,
          payloadJson: JSON.stringify(document.pack),
          publishedAt: document.publishedAt,
          installedAt: at,
        });
        useContentStore.getState().installRemotePack(document.pack, at);
        onInstalled?.(document.pack);
        return true;
      } catch (error) {
        reportConnectivityFailure(error);
        useContentStore.getState().setLastChecked(at);
        return false;
      }
    },
  };
}
