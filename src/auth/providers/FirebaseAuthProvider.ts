import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from '@react-native-firebase/auth';

import { getAuthOrNull } from '@/config/firebase';
import type { AuthProvider } from '@/auth/providers/AuthProvider';
import type { GoogleSignInFlow } from '@/auth/providers/GoogleAuthProvider';
import {
  authFailure,
  authSuccess,
  type AuthErrorKind,
  type AuthMethod,
  type AuthResult,
  type AuthSnapshot,
  type ParentIdentity,
} from '@/auth/types';

interface NormalizedError {
  kind: AuthErrorKind;
  message: string;
}

function toParentIdentity(user: User, method: AuthMethod): ParentIdentity {
  return {
    uid: user.uid,
    email: user.email ?? null,
    method,
  };
}

function normalizeAuthError(error: unknown): NormalizedError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return { kind: 'email-in-use', message: 'An account with this email already exists.' };
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return { kind: 'invalid-credentials', message: 'The email or password is incorrect.' };
    case 'auth/invalid-email':
      return { kind: 'invalid-email', message: 'Please enter a valid email address.' };
    case 'auth/weak-password':
      return { kind: 'weak-password', message: 'The password must be at least 6 characters.' };
    case 'auth/network-request-failed':
      return {
        kind: 'unknown',
        message: 'No internet connection. Check your network and try again.',
      };
    case 'auth/too-many-requests':
      return { kind: 'unknown', message: 'Too many attempts. Please wait a minute and try again.' };
    case 'auth/operation-not-allowed':
      return { kind: 'unknown', message: 'This sign-in method is not turned on yet.' };
    case 'auth/user-disabled':
      return { kind: 'unknown', message: 'This account has been disabled.' };
    default:
      return { kind: 'unknown', message: 'Something went wrong. Please try again.' };
  }
}

function unconfigured(): AuthResult {
  return authFailure({
    kind: 'unconfigured',
    message: 'Firebase authentication is not configured.',
  });
}

export class FirebaseAuthProvider implements AuthProvider {
  private listeners = new Set<(snapshot: AuthSnapshot) => void>();
  private current: AuthSnapshot = { status: 'loading', identity: null };
  private unsubscribed: (() => void) | null = null;

  private auth(): Auth | null {
    return getAuthOrNull();
  }

  subscribe(onChange: (snapshot: AuthSnapshot) => void): () => void {
    this.listeners.add(onChange);

    if (!this.unsubscribed) {
      const auth = this.auth();
      if (auth) {
        this.unsubscribed = onAuthStateChanged(auth, (user) => {
          const snapshot: AuthSnapshot = user
            ? { status: 'signedIn', identity: toParentIdentity(user, 'email') }
            : { status: 'signedOut', identity: null };
          this.current = snapshot;
          this.notify();
        });
      }
    }

    if (this.current.status !== 'loading' && !this.auth()) {
      this.current = { status: 'signedOut', identity: null };
    }

    onChange(this.current);
    return () => {
      this.listeners.delete(onChange);
    };
  }

  getCurrentSnapshot(): AuthSnapshot {
    return this.current;
  }

  private notify() {
    for (const listener of this.listeners) {
      listener(this.current);
    }
  }

  async signUpWithEmail(email: string, password: string): Promise<AuthResult> {
    const auth = this.auth();
    if (!auth) {
      return unconfigured();
    }
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      return authSuccess(toParentIdentity(user, 'email'));
    } catch (error) {
      return authFailure(normalizeAuthError(error));
    }
  }

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    const auth = this.auth();
    if (!auth) {
      return unconfigured();
    }
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      return authSuccess(toParentIdentity(user, 'email'));
    } catch (error) {
      return authFailure(normalizeAuthError(error));
    }
  }

  async signInWithGoogle(flow: GoogleSignInFlow): Promise<AuthResult> {
    const auth = this.auth();
    if (!auth) {
      return unconfigured();
    }
    const outcome = await flow();
    if (!outcome.ok) {
      if (outcome.reason === 'cancelled') {
        return authFailure({ kind: 'google-cancelled', message: 'Google sign-in was cancelled.' });
      }
      if (outcome.reason === 'unavailable') {
        return authFailure({
          kind: 'google-unavailable',
          message: 'Google sign-in is not configured.',
        });
      }
      return authFailure({ kind: 'unknown', message: 'Google sign-in failed. Please try again.' });
    }
    try {
      const credential = GoogleAuthProvider.credential(outcome.idToken);
      const userCredential = await signInWithCredential(auth, credential);
      return authSuccess(toParentIdentity(userCredential.user, 'google'));
    } catch (error) {
      return authFailure(normalizeAuthError(error));
    }
  }

  async signOut(): Promise<void> {
    const auth = this.auth();
    if (!auth) {
      return;
    }
    await signOut(auth);
  }
}

export const firebaseAuthProvider = new FirebaseAuthProvider();
