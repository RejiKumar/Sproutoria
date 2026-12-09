import { create } from 'zustand';

import { firebaseAuthProvider } from '@/auth/providers/FirebaseAuthProvider';
import type { GoogleSignInFlow } from '@/auth/providers/GoogleAuthProvider';
import type { AuthError, AuthMethod, AuthStatus } from '@/auth/types';

interface AuthState {
  status: AuthStatus;
  uid: string | null;
  email: string | null;
  method: AuthMethod | null;
  error: AuthError | null;
  pending: boolean;
  initialize: () => () => void;
  signUp: (email: string, password: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signInWithGoogle: (flow: GoogleSignInFlow) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  uid: null,
  email: null,
  method: null,
  error: null,
  pending: false,

  initialize: () => {
    const unsubscribe = firebaseAuthProvider.subscribe((snapshot) => {
      set({
        status: snapshot.status,
        uid: snapshot.identity?.uid ?? null,
        email: snapshot.identity?.email ?? null,
        method: snapshot.identity?.method ?? null,
      });
    });
    return unsubscribe;
  },

  signUp: async (email, password) => {
    set({ pending: true, error: null });
    const result = await firebaseAuthProvider.signUpWithEmail(email, password);
    set({ pending: false });
    if (result.error) {
      set({ error: result.error });
      return false;
    }
    return true;
  },

  signIn: async (email, password) => {
    set({ pending: true, error: null });
    const result = await firebaseAuthProvider.signInWithEmail(email, password);
    set({ pending: false });
    if (result.error) {
      set({ error: result.error });
      return false;
    }
    return true;
  },

  signInWithGoogle: async (flow) => {
    set({ pending: true, error: null });
    const result = await firebaseAuthProvider.signInWithGoogle(flow);
    set({ pending: false });
    if (result.error) {
      set({ error: result.error });
      return false;
    }
    return true;
  },

  signOut: async () => {
    set({ pending: true, error: null });
    await firebaseAuthProvider.signOut();
    set({ pending: false });
  },

  clearError: () => set({ error: null }),
}));

export function selectIsSignedIn(state: AuthState): boolean {
  return state.status === 'signedIn' && state.uid !== null;
}
