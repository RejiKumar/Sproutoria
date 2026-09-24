import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

import type { ContentPack } from '@/data/model/content';
import { bundledContentProvider } from '@/data/providers/BundledContentProvider';

export type ContentSource = 'bundled' | 'remote';

export interface ContentStatusInfo {
  source: ContentSource;
  bundledVersion: string;
  installedVersion: string | null;
  lastCheckedAt: number | null;
}

interface ContentStoreState extends ContentStatusInfo {
  pack: ContentPack;
  installRemotePack: (pack: ContentPack, at: number) => void;
  setLastChecked: (at: number) => void;
  reset: () => void;
}

const initialPack = bundledContentProvider.getContentPack();

const initial: ContentStoreState = {
  pack: initialPack,
  source: 'bundled',
  bundledVersion: initialPack.meta.version,
  installedVersion: null,
  lastCheckedAt: null,
  installRemotePack: (pack, at) =>
    setContentStore({
      pack,
      source: 'remote',
      installedVersion: pack.meta.version,
      lastCheckedAt: at,
    }),
  setLastChecked: (at) => setContentStore({ lastCheckedAt: at }),
  reset: () => setContentStore(initial),
};

export const useContentStore = create<ContentStoreState>()(() => initial);

function setContentStore(patch: Partial<ContentStoreState>): void {
  useContentStore.setState(patch);
}

export function useContentStatus(): ContentStatusInfo {
  return useContentStore(
    useShallow((state) => ({
      source: state.source,
      bundledVersion: state.bundledVersion,
      installedVersion: state.installedVersion,
      lastCheckedAt: state.lastCheckedAt,
    })),
  );
}

export function resetContentStore(): void {
  useContentStore.getState().reset();
}
