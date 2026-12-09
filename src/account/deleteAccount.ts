import { deleteUser, getAuth } from '@react-native-firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
} from '@react-native-firebase/firestore';

import { eraseLocalData, type EraseResult } from '@/privacy/erase';
import { CHILD_SLOT_IDS } from '@/parents/types/profile';

/** Firebase only lets a recently signed-in user delete their account. */
export const RECENT_SIGN_IN_MS = 4 * 60 * 1000;

export type DeleteAccountResult =
  | 'deleted'
  /** Account and cloud data are gone, but device data could not all be cleared. */
  | 'deleted-local-remains'
  | 'sign-in-again'
  | 'failed';

export interface DeleteAccountDeps {
  /** The signed-in parent, or null. */
  currentParent(): { uid: string; lastSignInAt: number } | null;
  deleteCloudData(uid: string): Promise<void>;
  deleteSignIn(): Promise<void>;
  eraseDevice(): Promise<EraseResult>;
  now(): number;
}

/**
 * Removes everything stored under parents/{uid}. Progression documents are addressed by child slot
 * id because deleting a child profile earlier leaves its progression document behind.
 */
async function deleteCloudData(uid: string): Promise<void> {
  const db = getFirestore();
  const sessions = await getDocs(collection(db, 'parents', uid, 'sessions'));
  for (const session of sessions.docs) {
    await deleteDoc(session.ref);
  }
  for (const childId of CHILD_SLOT_IDS) {
    await deleteDoc(doc(db, 'parents', uid, 'children', childId, 'meta', 'progression'));
    await deleteDoc(doc(db, 'parents', uid, 'children', childId));
  }
}

const firebaseDeps: DeleteAccountDeps = {
  currentParent() {
    const user = getAuth().currentUser;
    if (!user) {
      return null;
    }
    const last = Date.parse(user.metadata.lastSignInTime ?? '');
    return { uid: user.uid, lastSignInAt: Number.isFinite(last) ? last : 0 };
  },
  deleteCloudData,
  async deleteSignIn() {
    const user = getAuth().currentUser;
    if (user) {
      await deleteUser(user);
    }
  },
  eraseDevice: () => eraseLocalData(true),
  now: () => Date.now(),
};

export async function deleteParentAccount(
  deps: DeleteAccountDeps = firebaseDeps,
): Promise<DeleteAccountResult> {
  try {
    const parent = deps.currentParent();
    // Checked before anything is removed, so a stale sign-in never leaves a half-deleted account.
    if (!parent || deps.now() - parent.lastSignInAt > RECENT_SIGN_IN_MS) {
      return 'sign-in-again';
    }
    await deps.deleteCloudData(parent.uid);
    await deps.deleteSignIn();
  } catch {
    return 'failed';
  }
  const erased = await deps.eraseDevice().catch(() => 'failed' as const);
  return erased === 'erased' ? 'deleted' : 'deleted-local-remains';
}
