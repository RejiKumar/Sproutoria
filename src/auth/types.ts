export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

export type AuthMethod = 'email' | 'google';

export type AuthErrorKind =
  | 'unconfigured'
  | 'email-in-use'
  | 'invalid-credentials'
  | 'invalid-email'
  | 'weak-password'
  | 'google-unavailable'
  | 'google-cancelled'
  | 'unknown';

export interface AuthError {
  kind: AuthErrorKind;
  message: string;
}

export interface ParentIdentity {
  uid: string;
  email: string | null;
  method: AuthMethod | null;
}

export interface AuthSnapshot {
  status: AuthStatus;
  identity: ParentIdentity | null;
}

export interface AuthResult {
  identity: ParentIdentity | null;
  error: AuthError | null;
}

export function authSuccess(identity: ParentIdentity): AuthResult {
  return { identity, error: null };
}

export function authFailure(error: AuthError): AuthResult {
  return { identity: null, error };
}
