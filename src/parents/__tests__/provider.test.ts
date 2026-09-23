import { beforeEach, describe, expect, it, jest } from '@jest/globals';

type DocRef = { [key: string]: unknown; segments: string[] };
type DocSnapshot = {
  exists: () => boolean;
  data?: () => { [key: string]: unknown };
};
type DocList = { docs: DocSnapshot[] };

const mockGetDocs = jest.fn<() => Promise<DocList>>(async () => ({ docs: [] }));
const mockGetDoc = jest.fn<(ref: DocRef) => Promise<DocSnapshot>>(async () => ({
  exists: () => false,
}));
const mockSetDoc = jest.fn<(ref: DocRef, data: { [key: string]: unknown }) => Promise<void>>(
  async () => undefined,
);
const mockDeleteDoc = jest.fn<(ref: DocRef) => Promise<void>>(async () => undefined);
const mockCollection = jest.fn<(db: unknown, ...segments: string[]) => DocRef>(
  (db: unknown, ...segments: string[]) => ({
    __isCollection: true,
    segments,
    db,
  }),
);
const mockDoc = jest.fn<(refOrDb: unknown, ...segments: string[]) => DocRef>(
  (refOrDb: unknown, ...segments: string[]) => ({
    __isDoc: true,
    refOrDb,
    segments,
  }),
);
const mockQuery = jest.fn<(ref: unknown) => unknown>((ref: unknown) => ref);

jest.mock('firebase/firestore', () => ({
  collection: mockCollection,
  doc: mockDoc,
  getDocs: mockGetDocs,
  getDoc: mockGetDoc,
  setDoc: mockSetDoc,
  deleteDoc: mockDeleteDoc,
  query: mockQuery,
}));

let mockSignedInUid: string | null = 'uid-owner';

jest.mock('@/config/firebase', () => ({
  getFirestoreOrNull: () => ({ name: 'test-firestore' }),
  getAuthOrNull: () => ({ currentUser: mockSignedInUid ? { uid: mockSignedInUid } : null }),
}));

type ParentProviderModule = typeof import('@/parents/providers/FirestoreParentProvider');

function loadProvider(): ParentProviderModule {
  let mod: ParentProviderModule | undefined;
  jest.isolateModules(() => {
    mod = jest.requireActual('@/parents/providers/FirestoreParentProvider') as ParentProviderModule;
  });
  if (!mod) throw new Error('failed to load FirestoreParentProvider');
  return mod;
}

function docData(docRef: unknown): string[] {
  return (docRef as { segments: string[] }).segments;
}

describe('FirestoreParentProvider ownership scoping', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSignedInUid = 'uid-owner';
  });

  it('builds all paths from the signed-in uid, never from the caller', async () => {
    const { firestoreParentProvider } = loadProvider();
    await firestoreParentProvider.listChildren();

    const collectionCall = mockCollection.mock.calls[0];
    expect(collectionCall.slice(1).join('/')).toBe('parents/uid-owner/children');
  });

  it('creates a child into the first available slot and writes the childId', async () => {
    const { firestoreParentProvider } = loadProvider();
    mockGetDoc
      .mockResolvedValueOnce({ exists: () => true })
      .mockResolvedValueOnce({ exists: () => false });

    const result = await firestoreParentProvider.createChild({
      nickname: 'Mia',
      avatarId: 'sprout-flower',
      ageBand: 'early',
    });

    expect(result.error).toBeNull();
    expect(result.profile?.childId).toBe('slot1');
    const setCall = mockSetDoc.mock.calls[0];
    expect(docData(setCall[0])).toContain('slot1');
    expect(setCall[1]).toMatchObject({ nickname: 'Mia' });
  });

  it('rejects creating a fourth child with a limit error', async () => {
    const { firestoreParentProvider } = loadProvider();
    mockGetDoc.mockResolvedValue({ exists: () => true });

    const result = await firestoreParentProvider.createChild({
      nickname: 'Fourth',
      avatarId: 'sprout-sun',
      ageBand: 'late',
    });

    expect(result.error?.kind).toBe('limit-reached');
    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it('deletes only an existing owned slot', async () => {
    const { firestoreParentProvider } = loadProvider();
    const result = await firestoreParentProvider.deleteChild('slot2');
    expect(result.error).toBeNull();
    const deleteCall = mockDeleteDoc.mock.calls[0];
    expect(docData(deleteCall[0])).toContain('slot2');
  });

  it('rejects deleting an unknown slot id', async () => {
    const { firestoreParentProvider } = loadProvider();
    const result = await firestoreParentProvider.deleteChild('not-a-slot');
    expect(result.error?.kind).toBe('not-found');
    expect(mockDeleteDoc).not.toHaveBeenCalled();
  });

  it('returns a signed-out error when there is no current session', async () => {
    mockSignedInUid = null;
    const { firestoreParentProvider } = loadProvider();
    const result = await firestoreParentProvider.createChild({
      nickname: 'Mia',
      avatarId: 'sprout-flower',
      ageBand: 'early',
    });
    expect(result.error?.kind).toBe('signed-out');
  });

  it('reads a child only from the signed-in parent path', async () => {
    const { firestoreParentProvider } = loadProvider();
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        childId: 'slot0',
        nickname: 'Mia',
        avatarId: 'sprout-flower',
        ageBand: 'early',
        createdAt: 1,
        updatedAt: 1,
      }),
    });

    const result = await firestoreParentProvider.getChild('slot0');
    expect(result.error).toBeNull();

    const collectionCall = mockCollection.mock.calls[0];
    expect(collectionCall.slice(1).join('/')).toBe('parents/uid-owner/children');
    const docCall = mockDoc.mock.calls[0];
    expect(docCall[1]).toBe('slot0');
  });
});
