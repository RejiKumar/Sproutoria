import pack from '@/data/bundled/content-pack.json';
import type { ContentProvider } from '@/data/providers/ContentProvider';
import type { ContentPack } from '@/data/types/content';

export class BundledContentProvider implements ContentProvider {
  readonly version = pack.meta.version;

  getContentPack(): ContentPack {
    return pack as ContentPack;
  }
}

export const bundledContentProvider = new BundledContentProvider();
