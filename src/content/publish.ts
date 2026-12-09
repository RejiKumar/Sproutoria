import type { ContentPack } from '../data/model/content';
import { validateContentPack, type ContentPackError } from '../data/model/validate';
import { contentChecksum } from './hash';

export interface ContentDocument {
  pack: ContentPack;
  checksum: string;
  publishedAt: number;
}

export type ContentDocumentResult =
  { ok: true; document: ContentDocument } | { ok: false; errors: ContentPackError[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function buildContentDocument(pack: ContentPack): ContentDocument {
  return {
    pack,
    checksum: contentChecksum(pack),
    publishedAt: Date.now(),
  };
}

export function validateContentDocument(input: unknown): ContentDocumentResult {
  if (!isRecord(input)) {
    return {
      ok: false,
      errors: [{ path: 'document', message: 'Content document must be an object.' }],
    };
  }
  if (typeof input.publishedAt !== 'number') {
    return {
      ok: false,
      errors: [{ path: 'publishedAt', message: 'publishedAt must be a number.' }],
    };
  }
  if (typeof input.checksum !== 'string' || input.checksum.length === 0) {
    return {
      ok: false,
      errors: [{ path: 'checksum', message: 'checksum must be a non-empty string.' }],
    };
  }
  const packResult = validateContentPack(input.pack);
  if (!packResult.ok) {
    return packResult;
  }
  const pack = input.pack as ContentPack;
  const expected = contentChecksum(pack);
  if (expected !== input.checksum) {
    return {
      ok: false,
      errors: [{ path: 'checksum', message: `Checksum mismatch; expected ${expected}.` }],
    };
  }
  return {
    ok: true,
    document: {
      pack,
      checksum: input.checksum,
      publishedAt: input.publishedAt,
    },
  };
}
