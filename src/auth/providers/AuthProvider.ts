import type { AuthResult, AuthSnapshot } from '@/auth/types';
import type { GoogleSignInFlow } from '@/auth/providers/GoogleAuthProvider';

export interface AuthProvider {
  subscribe(onChange: (snapshot: AuthSnapshot) => void): () => void;
  getCurrentSnapshot(): AuthSnapshot;
  signUpWithEmail(email: string, password: string): Promise<AuthResult>;
  signInWithEmail(email: string, password: string): Promise<AuthResult>;
  signInWithGoogle(flow: GoogleSignInFlow): Promise<AuthResult>;
  signOut(): Promise<void>;
}
