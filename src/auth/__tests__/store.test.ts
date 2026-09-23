import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { AuthResult, AuthSnapshot } from '@/auth/types';
import { authFailure, authSuccess } from '@/auth/types';

type MockAuth = {
  subscribe: jest.Mock<(onChange: (snapshot: AuthSnapshot) => void) => () => void>;
  getCurrentSnapshot: jest.Mock<() => AuthSnapshot>;
  signUpWithEmail: jest.Mock<(email: string, password: string) => Promise<AuthResult>>;
  signInWithEmail: jest.Mock<(email: string, password: string) => Promise<AuthResult>>;
  signInWithGoogle: jest.Mock<(flow: unknown) => Promise<AuthResult>>;
  signOut: jest.Mock<() => Promise<void>>;
};

const mockProvider: MockAuth = {
  subscribe: jest.fn(),
  getCurrentSnapshot: jest.fn(),
  signUpWithEmail: jest.fn(),
  signInWithEmail: jest.fn(),
  signInWithGoogle: jest.fn(),
  signOut: jest.fn(),
};

jest.mock('@/auth/providers/FirebaseAuthProvider', () => ({
  firebaseAuthProvider: mockProvider,
}));

type AuthStoreModule = typeof import('@/auth/store');

function loadStore(): AuthStoreModule['useAuthStore'] {
  let mod: AuthStoreModule | undefined;
  jest.isolateModules(() => {
    mod = jest.requireActual('@/auth/store') as AuthStoreModule;
  });
  if (!mod) throw new Error('failed to load auth store');
  return mod.useAuthStore;
}

describe('auth store', () => {
  let useAuthStore: AuthStoreModule['useAuthStore'];

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore = loadStore();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('starts in the loading state', () => {
    expect(useAuthStore.getState().status).toBe('loading');
  });

  it('applies snapshots from the provider subscription on initialize', () => {
    const emit: { current: ((snapshot: AuthSnapshot) => void) | null } = { current: null };
    mockProvider.subscribe.mockImplementation((onChange) => {
      emit.current = onChange;
      return () => {
        emit.current = null;
      };
    });

    const unsubscribe = useAuthStore.getState().initialize();
    expect(mockProvider.subscribe).toHaveBeenCalled();

    emit.current?.({
      status: 'signedIn',
      identity: { uid: 'uid-1', email: 'a@b.com', method: 'email' },
    });
    const state = useAuthStore.getState();
    expect(state.status).toBe('signedIn');
    expect(state.uid).toBe('uid-1');
    expect(state.email).toBe('a@b.com');

    emit.current?.({ status: 'signedOut', identity: null });
    expect(useAuthStore.getState().status).toBe('signedOut');

    unsubscribe();
  });

  it('signUp succeeds and clears pending state', async () => {
    mockProvider.signUpWithEmail.mockResolvedValue(
      authSuccess({ uid: 'uid-2', email: 'new@b.com', method: 'email' }),
    );

    const ok = await useAuthStore.getState().signUp('new@b.com', 'password');
    const state = useAuthStore.getState();

    expect(ok).toBe(true);
    expect(state.pending).toBe(false);
    expect(state.error).toBeNull();
    expect(mockProvider.signUpWithEmail).toHaveBeenCalledWith('new@b.com', 'password');
  });

  it('signUp surfaces a normalized error', async () => {
    mockProvider.signUpWithEmail.mockResolvedValue(
      authFailure({ kind: 'email-in-use', message: 'An account with this email already exists.' }),
    );

    const ok = await useAuthStore.getState().signUp('dup@b.com', 'password');
    const state = useAuthStore.getState();

    expect(ok).toBe(false);
    expect(state.pending).toBe(false);
    expect(state.error?.kind).toBe('email-in-use');
  });

  it('signIn succeeds for valid credentials', async () => {
    mockProvider.signInWithEmail.mockResolvedValue(
      authSuccess({ uid: 'uid-3', email: 'ok@b.com', method: 'email' }),
    );

    const ok = await useAuthStore.getState().signIn('ok@b.com', 'password');
    expect(ok).toBe(true);
    expect(useAuthStore.getState().error).toBeNull();
  });

  it('signIn surfaces invalid-credentials errors', async () => {
    mockProvider.signInWithEmail.mockResolvedValue(
      authFailure({ kind: 'invalid-credentials', message: 'The email or password is incorrect.' }),
    );

    const ok = await useAuthStore.getState().signIn('bad@b.com', 'nope');
    expect(ok).toBe(false);
    expect(useAuthStore.getState().error?.kind).toBe('invalid-credentials');
  });

  it('signInWithGoogle passes the flow through to the provider', async () => {
    mockProvider.signInWithGoogle.mockResolvedValue(
      authSuccess({ uid: 'uid-g', email: 'g@b.com', method: 'google' }),
    );
    const flow = async () => ({ ok: true as const, idToken: 'id-token' });

    const ok = await useAuthStore.getState().signInWithGoogle(flow);
    expect(ok).toBe(true);
    expect(mockProvider.signInWithGoogle).toHaveBeenCalledWith(flow);
  });

  it('signOut invokes the provider', async () => {
    mockProvider.signOut.mockResolvedValue(undefined);

    await useAuthStore.getState().signOut();
    expect(mockProvider.signOut).toHaveBeenCalled();
    expect(useAuthStore.getState().pending).toBe(false);
  });

  it('clearError resets the error', async () => {
    mockProvider.signInWithEmail.mockResolvedValue(
      authFailure({ kind: 'invalid-credentials', message: 'nope' }),
    );
    await useAuthStore.getState().signIn('bad@b.com', 'x');
    expect(useAuthStore.getState().error).not.toBeNull();

    useAuthStore.getState().clearError();
    expect(useAuthStore.getState().error).toBeNull();
  });
});
