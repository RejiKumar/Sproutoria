import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  setDoc,
} from '@react-native-firebase/firestore';

import { isAgeBand, isAvatarId } from '@/parents/types/profile';
import type { ChildProfile } from '@/parents/types/profile';
import type { ProgressionSyncPayload, SessionSyncRecord } from '@/sync/ops';

/**
 * The cloud half of local-first sync. Every method is awaited and throws on
 * failure so the SyncCoordinator can apply its conflict policy; retries are
 * idempotent because each write targets a stable Firestore document id.
 */
export interface CloudWriteGateway {
  upsertChild(parentUid: string, profile: ChildProfile): Promise<void>;
  deleteChild(parentUid: string, childId: string): Promise<void>;
  syncProgression(
    parentUid: string,
    childId: string,
    payload: ProgressionSyncPayload,
  ): Promise<void>;
  appendSession(parentUid: string, session: SessionSyncRecord): Promise<void>;
  pullChildren(parentUid: string): Promise<ChildProfile[]>;
}

const PARENTS_COLLECTION = 'parents';

function childrenRef(parentUid: string) {
  return collection(getFirestore(), PARENTS_COLLECTION, parentUid, 'children');
}

function childRef(parentUid: string, childId: string) {
  return doc(getFirestore(), PARENTS_COLLECTION, parentUid, 'children', childId);
}

function progressionRef(parentUid: string, childId: string) {
  return doc(
    getFirestore(),
    PARENTS_COLLECTION,
    parentUid,
    'children',
    childId,
    'meta',
    'progression',
  );
}

function sessionsRef(parentUid: string) {
  return collection(getFirestore(), PARENTS_COLLECTION, parentUid, 'sessions');
}

function toChildProfile(value: unknown): ChildProfile | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const { childId, nickname, avatarId, ageBand, createdAt, updatedAt } = record;
  if (
    typeof childId !== 'string' ||
    typeof nickname !== 'string' ||
    typeof avatarId !== 'string' ||
    typeof ageBand !== 'string' ||
    typeof createdAt !== 'number' ||
    typeof updatedAt !== 'number' ||
    !isAvatarId(avatarId) ||
    !isAgeBand(ageBand)
  ) {
    return null;
  }
  return { childId, nickname, avatarId, ageBand, createdAt, updatedAt };
}

export function createFirestoreCloudGateway(): CloudWriteGateway {
  return {
    async upsertChild(parentUid, profile) {
      await setDoc(childRef(parentUid, profile.childId), profile, { merge: true });
    },
    async deleteChild(parentUid, childId) {
      await deleteDoc(childRef(parentUid, childId));
    },
    async syncProgression(parentUid, childId, payload) {
      await setDoc(
        progressionRef(parentUid, childId),
        {
          revision: payload.revision,
          updatedAt: payload.state.updatedAt ?? Date.now(),
          state: payload.state,
        },
        { merge: true },
      );
    },
    async appendSession(parentUid, session) {
      await setDoc(
        doc(sessionsRef(parentUid), session.sessionId),
        {
          childId: session.childId,
          gameId: session.gameId,
          gameName: session.gameName,
          stars: session.stars,
          xp: session.xp,
          completedAt: session.completedAt,
        },
        { merge: true },
      );
    },
    async pullChildren(parentUid) {
      const snapshot = await getDocs(childrenRef(parentUid));
      const profiles: ChildProfile[] = [];
      snapshot.docs.forEach((snapshotDoc) => {
        const profile = toChildProfile(snapshotDoc.data());
        if (profile) {
          profiles.push(profile);
        }
      });
      return profiles;
    },
  };
}
