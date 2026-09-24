import { describe, expect, it, jest } from '@jest/globals';
import { getDoc } from '@react-native-firebase/firestore';
import type { DocumentSnapshot } from '@react-native-firebase/firestore';

import { createFirestoreContentGateway } from '@/content/gateway';
import { buildContentDocument } from '@/content/publish';

import { makePack } from './fixtures';

function snapshot(data: unknown, exists: boolean): DocumentSnapshot {
  return { exists, data: () => data } as unknown as DocumentSnapshot;
}

const mockGetDoc = getDoc as jest.Mock<() => Promise<DocumentSnapshot>>;

describe('createFirestoreContentGateway', () => {
  it('returns null when the aggregate document does not exist', async () => {
    mockGetDoc.mockResolvedValueOnce(snapshot(undefined, false));
    const gateway = createFirestoreContentGateway();
    expect(await gateway.readContentDocument('en')).toBeNull();
  });

  it('returns a validated document when present', async () => {
    const document = buildContentDocument(
      makePack({ meta: { schemaVersion: 1, version: '0.5.0', packName: 'remote', locale: 'en' } }),
    );
    mockGetDoc.mockResolvedValueOnce(snapshot(document, true));
    const gateway = createFirestoreContentGateway();
    const result = await gateway.readContentDocument('en');
    expect(result?.pack.meta.version).toBe('0.5.0');
    expect(result?.checksum).toBe(document.checksum);
  });

  it('returns null for an invalid or tampered document', async () => {
    mockGetDoc.mockResolvedValueOnce(
      snapshot({ publishedAt: 1, checksum: 'sha-fnv1a:00000000', pack: {} }, true),
    );
    const gateway = createFirestoreContentGateway();
    expect(await gateway.readContentDocument('en')).toBeNull();
  });
});
