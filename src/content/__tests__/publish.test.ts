import { describe, expect, it } from '@jest/globals';

import { contentChecksum } from '@/content/hash';
import { buildContentDocument, validateContentDocument } from '@/content/publish';

import { makePack } from './fixtures';

describe('buildContentDocument', () => {
  it('builds a single aggregate document from a valid pack', () => {
    const pack = makePack({
      meta: { schemaVersion: 1, version: '0.4.0', packName: 'test', locale: 'en' },
    });
    const document = buildContentDocument(pack);
    expect(document.pack).toBe(pack);
    expect(document.checksum).toBe(contentChecksum(pack));
    expect(typeof document.publishedAt).toBe('number');
  });
});

describe('validateContentDocument', () => {
  it('accepts a document built from a valid pack', () => {
    const document = buildContentDocument(makePack());
    const result = validateContentDocument(document);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.document.pack.meta.version).toBe('0.3.0');
    }
  });

  it('rejects a non-object document', () => {
    const result = validateContentDocument(null);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].path).toBe('document');
    }
  });

  it('rejects when publishedAt is missing', () => {
    const document = buildContentDocument(makePack()) as unknown as Record<string, unknown>;
    delete document.publishedAt;
    const result = validateContentDocument(document);
    expect(result.ok).toBe(false);
  });

  it('rejects a structurally invalid pack', () => {
    const document = buildContentDocument(makePack());
    const broken = {
      ...document,
      pack: { ...document.pack, meta: { ...document.pack.meta, schemaVersion: 99 } },
    };
    expect(validateContentDocument(broken).ok).toBe(false);
  });

  it('rejects a checksum mismatch', () => {
    const document = buildContentDocument(makePack());
    expect(validateContentDocument({ ...document, checksum: 'sha-fnv1a:00000000' }).ok).toBe(false);
  });
});
