export type { AuthProvider } from '@/auth/providers/AuthProvider';
export { firebaseAuthProvider } from '@/auth/providers/FirebaseAuthProvider';
export {
  isGoogleSignInConfigured,
  useGoogleSignInFlow,
  type GoogleSignInFlow,
  type GoogleSignInOutcome,
} from '@/auth/providers/GoogleAuthProvider';
export { useAuth, useAuthActions } from '@/auth/hooks';
export { useAuthStore, selectIsSignedIn } from '@/auth/store';
export { authFailure, authSuccess, type AuthError, type AuthStatus } from '@/auth/types';
