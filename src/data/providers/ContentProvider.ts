import type { ContentPack } from '@/data/model/content';
import type { ContentPackValidationResult } from '@/data/model/validate';

export interface ContentProvider {
  readonly version: string;
  readonly schemaVersion: number;
  getContentPack(): ContentPack;
  validate(): ContentPackValidationResult;
}
