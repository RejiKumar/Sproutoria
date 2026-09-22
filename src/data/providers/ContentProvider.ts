import type { ContentPack } from '@/data/types/content';

export interface ContentProvider {
  readonly version: string;
  getContentPack(): ContentPack;
}
