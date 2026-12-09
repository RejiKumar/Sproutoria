/* eslint-disable @typescript-eslint/no-require-imports -- the native module is required lazily on purpose */
import { useMemo } from 'react';

import { env } from '@/config/env';

export type GoogleSignInOutcome =
  { ok: true; idToken: string } | { ok: false; reason: 'unavailable' | 'cancelled' | 'failed' };

export type GoogleSignInFlow = () => Promise<GoogleSignInOutcome>;

type GoogleSigninModule = typeof import('@react-native-google-signin/google-signin');

/**
 * Native Google sign-in. The browser (expo-auth-session) flow cannot work for an Android app: Google
 * rejects a custom-scheme redirect for a web client ("invalid_client / OAuth client was not found").
 * The native flow uses the app's package name + signing SHA-1 (registered in Firebase) and a *web*
 * client id only to mint the id token Firebase needs.
 */
function createNativeFlow(webClientId: string): GoogleSignInFlow {
  return async () => {
    try {
      const { GoogleSignin, isErrorWithCode, statusCodes } =
        require('@react-native-google-signin/google-signin') as GoogleSigninModule;
      GoogleSignin.configure({ webClientId });
      try {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const response = await GoogleSignin.signIn();
        if (response.type !== 'success') {
          return { ok: false, reason: 'cancelled' };
        }
        const idToken = response.data.idToken;
        return idToken ? { ok: true, idToken } : { ok: false, reason: 'failed' };
      } catch (error) {
        if (isErrorWithCode(error)) {
          if (error.code === statusCodes.SIGN_IN_CANCELLED) {
            return { ok: false, reason: 'cancelled' };
          }
          if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
            return { ok: false, reason: 'unavailable' };
          }
        }
        return { ok: false, reason: 'failed' };
      }
    } catch {
      // Native module missing (e.g. an older dev client).
      return { ok: false, reason: 'unavailable' };
    }
  };
}

/**
 * Returns a Google sign-in flow plus whether Google is configured. `EXPO_PUBLIC_GOOGLE_CLIENT_ID`
 * must be the Firebase project's **Web client ID** (OAuth client of type "Web application").
 */
export function useGoogleSignInFlow(): { flow: GoogleSignInFlow | null; configured: boolean } {
  const clientId = env.googleSignIn.clientId;
  const flow = useMemo(() => (clientId ? createNativeFlow(clientId) : null), [clientId]);
  return { flow, configured: isGoogleSignInConfigured() };
}

export function isGoogleSignInConfigured(): boolean {
  return env.googleSignIn.enabled;
}
