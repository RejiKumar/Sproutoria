import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockCredential = jest.fn((idToken: string) => ({ token: idToken }));
const mockSignInWithCredential = jest.fn(async (auth: unknown, credential: unknown) => ({
  user: { uid: 'uid-g', email: 'g@b.com', credential },
}));
const mockSignOut = jest.fn(async () => undefined);
const mockOnAuthStateChanged = jest.fn(() => jest.fn());
const mockCreateUser = jest.fn(async () => ({ user: {} }));
const mockSignInEmail = jest.fn(async () => ({ user: {} }));

jest.mock('@react-native-firebase/auth', () => ({
  GoogleAuthProvider: { credential: mockCredential },
  signInWithCredential: mockSignInWithCredential,
  signOut: mockSignOut,
  onAuthStateChanged: mockOnAuthStateChanged,
  createUserWithEmailAndPassword: mockCreateUser,
  signInWithEmailAndPassword: mockSignInEmail,
}));

jest.mock('@/config/firebase', () => ({
  getAuthOrNull: () => ({ currentUser: { uid: 'uid-g', email: 'g@b.com' } }),
}));

type ProviderModule = typeof import('@/auth/providers/FirebaseAuthProvider');

function loadProvider(): ProviderModule {
  let mod: ProviderModule | undefined;
  jest.isolateModules(() => {
    mod = jest.requireActual('@/auth/providers/FirebaseAuthProvider') as ProviderModule;
  });
  if (!mod) throw new Error('failed to load FirebaseAuthProvider');
  return mod;
}

describe('google sign-in credential exchange', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('exchanges an id token for a firebase credential and signs in', async () => {
    const { firebaseAuthProvider } = loadProvider();
    const flow = async () => ({ ok: true as const, idToken: 'id-token-abc' });

    const result = await firebaseAuthProvider.signInWithGoogle(flow);

    expect(mockCredential).toHaveBeenCalledWith('id-token-abc');
    expect(mockSignInWithCredential).toHaveBeenCalledTimes(1);
    expect(result.error).toBeNull();
    expect(result.identity?.method).toBe('google');
  });

  it('treats a cancelled flow as google-cancelled', async () => {
    const { firebaseAuthProvider } = loadProvider();
    const flow = async () => ({ ok: false as const, reason: 'cancelled' as const });

    const result = await firebaseAuthProvider.signInWithGoogle(flow);
    expect(mockSignInWithCredential).not.toHaveBeenCalled();
    expect(result.error?.kind).toBe('google-cancelled');
  });

  it('treats a failed flow without throwing', async () => {
    const { firebaseAuthProvider } = loadProvider();
    const flow = async () => ({ ok: false as const, reason: 'failed' as const });

    const result = await firebaseAuthProvider.signInWithGoogle(flow);
    expect(result.error?.kind).toBe('unknown');
  });

  it('reports google-unavailable when the flow is unavailable', async () => {
    const { firebaseAuthProvider } = loadProvider();
    const flow = async () => ({ ok: false as const, reason: 'unavailable' as const });

    const result = await firebaseAuthProvider.signInWithGoogle(flow);
    expect(result.error?.kind).toBe('google-unavailable');
  });

  it('imports without throwing when Google is unconfigured', async () => {
    expect(() => loadProvider()).not.toThrow();
  });
});
