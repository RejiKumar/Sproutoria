import * as Google from 'expo-auth-session/providers/google';
import { useMemo } from 'react';

import { env } from '@/config/env';

export type GoogleSignInOutcome =
  { ok: true; idToken: string } | { ok: false; reason: 'unavailable' | 'cancelled' | 'failed' };

export type GoogleSignInFlow = () => Promise<GoogleSignInOutcome>;

function useGoogleAuthFlow(): GoogleSignInFlow | null {
  const clientId = env.googleSignIn.clientId;
  const [request, , promptAsync] = Google.useIdTokenAuthRequest(
    useMemo(() => ({ clientId }), [clientId]),
    useMemo(() => ({ scheme: 'wondersprout' }), []),
  );

  if (!request) {
    return null;
  }

  return async () => {
    const result = await promptAsync();
    if (result.type !== 'success') {
      return { ok: false, reason: result.type === 'cancel' ? 'cancelled' : 'failed' };
    }
    const idToken = result.params?.id_token;
    if (!idToken) {
      return { ok: false, reason: 'failed' };
    }
    return { ok: true, idToken };
  };
}

/**
 * Returns a Google sign-in flow (or null while the OAuth request is still
 * being prepared) plus whether Google is configured. When invoked from a React
 * event handler the flow opens the browser OAuth consent screen and yields an
 * id token for the caller to exchange into a Firebase credential.
 */
export function useGoogleSignInFlow(): { flow: GoogleSignInFlow | null; configured: boolean } {
  const flow = useGoogleAuthFlow();
  return { flow, configured: isGoogleSignInConfigured() };
}

export function isGoogleSignInConfigured(): boolean {
  return env.googleSignIn.enabled;
}
