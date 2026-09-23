import rawPack from '@/data/bundled/content-pack.json';
import { SUPPORTED_SCHEMA_VERSION, type ContentPack } from '@/data/model/content';
import type { ContentProvider } from '@/data/providers/ContentProvider';
import { validateContentPack, type ContentPackValidationResult } from '@/data/model/validate';

export class BundledContentProvider implements ContentProvider {
  readonly version: string;
  readonly schemaVersion = SUPPORTED_SCHEMA_VERSION;
  private readonly pack: ContentPack;
  private readonly validation: ContentPackValidationResult;

  constructor(pack: unknown = rawPack) {
    this.validation = validateContentPack(pack);
    this.pack = pack as ContentPack;
    this.version = this.pack.meta.version;
  }

  getContentPack(): ContentPack {
    return this.pack;
  }

  validate(): ContentPackValidationResult {
    return this.validation;
  }
}

export const bundledContentProvider = new BundledContentProvider();
