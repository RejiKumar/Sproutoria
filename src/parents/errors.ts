import type { ParentError } from '@/parents/providers/ParentProvider';

const OFFLINE_CODES = new Set([
  'firestore/unavailable',
  'firestore/cancelled',
  'firestore/deadline-exceeded',
  'firestore/network-error',
]);

const OFFLINE_MARKERS = ['offline', 'network', 'unavailable', 'timed out', 'deadline'];

export function isOfflineError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const code = 'code' in error ? String((error as { code: unknown }).code) : '';
  if (code !== '' && code !== 'undefined') {
    return OFFLINE_CODES.has(code);
  }
  const message = 'message' in error ? String((error as { message: unknown }).message ?? '') : '';
  return OFFLINE_MARKERS.some((marker) => message.toLowerCase().includes(marker));
}

function toCode(error: unknown): string {
  if (typeof error !== 'object' || error === null) {
    return '';
  }
  const raw = (error as { code?: unknown }).code;
  return typeof raw === 'string' ? raw : '';
}

/**
 * Normalizes Firestore failures into the parent domain error vocabulary.
 * Server-side refusals of a synced write (a slot that another device took, or
 * a rule violation) surface as `conflict` — the server stays authoritative and
 * the next server read reflects the true state.
 */
export function mapFirestoreError(error: unknown): ParentError {
  const code = toCode(error);
  switch (code) {
    case 'firestore/permission-denied':
    case 'firestore/aborted':
      return {
        kind: 'conflict',
        message: 'This change could not be saved because it conflicts with the latest data.',
      };
    case 'firestore/not-found':
      return { kind: 'not-found', message: 'Child profile not found.' };
    case 'firestore/unavailable':
      return { kind: 'unknown', message: 'You appear to be offline. Please try again.' };
    default:
      return { kind: 'unknown', message: 'Something went wrong while syncing. Please try again.' };
  }
}
