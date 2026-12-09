import { useAuthStore } from '@/auth/store';
import type { AuthError, AuthMethod, AuthStatus } from '@/auth/types';

export interface AuthView {
  status: AuthStatus;
  uid: string | null;
  email: string | null;
  method: AuthMethod | null;
  isSignedIn: boolean;
  error: AuthError | null;
  pending: boolean;
}

export function useAuth(): AuthView {
  const status = useAuthStore((s) => s.status);
  const uid = useAuthStore((s) => s.uid);
  const email = useAuthStore((s) => s.email);
  const method = useAuthStore((s) => s.method);
  const error = useAuthStore((s) => s.error);
  const pending = useAuthStore((s) => s.pending);
  return {
    status,
    uid,
    email,
    method,
    isSignedIn: status === 'signedIn' && uid !== null,
    error,
    pending,
  };
}

export function useAuthActions() {
  const signUp = useAuthStore((s) => s.signUp);
  const signIn = useAuthStore((s) => s.signIn);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signOut = useAuthStore((s) => s.signOut);
  const clearError = useAuthStore((s) => s.clearError);
  return { signUp, signIn, signInWithGoogle, signOut, clearError };
}
