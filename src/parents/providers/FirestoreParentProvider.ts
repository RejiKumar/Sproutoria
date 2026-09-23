import {
  collection,
  doc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  setDoc,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';

import { getAuthOrNull, getFirestoreOrNull } from '@/config/firebase';
import {
  type CreateChildResult,
  type DeleteChildResult,
  type GetChildResult,
  type ParentError,
  type ParentProvider,
} from '@/parents/providers/ParentProvider';
import { CHILD_SLOT_IDS, type ChildProfile, type ChildSlotId } from '@/parents/types/profile';

interface CreateChildInput {
  nickname: string;
  avatarId: string;
  ageBand: string;
}

function toChildProfile(snapshot: QueryDocumentSnapshot): ChildProfile {
  const data = snapshot.data();
  return {
    childId: data.childId,
    nickname: data.nickname,
    avatarId: data.avatarId,
    ageBand: data.ageBand,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

function childNotFound(): ParentError {
  return { kind: 'not-found', message: 'Child profile not found.' };
}

export class FirestoreParentProvider implements ParentProvider {
  private ownerUid(): string | null {
    const auth = getAuthOrNull();
    return auth?.currentUser?.uid ?? null;
  }

  private childrenRef(uid: string) {
    const db = getFirestoreOrNull();
    if (!db) {
      return null;
    }
    return collection(db, 'parents', uid, 'children');
  }

  async getParent(): Promise<{ uid: string } | null> {
    const uid = this.ownerUid();
    return uid ? { uid } : null;
  }

  async listChildren(): Promise<ChildProfile[]> {
    const uid = this.ownerUid();
    const ref = uid ? this.childrenRef(uid) : null;
    if (!ref) {
      return [];
    }
    const items = await getDocs(query(ref));
    return items.docs.map(toChildProfile);
  }

  async getChild(childId: string): Promise<GetChildResult> {
    const uid = this.ownerUid();
    if (!uid) {
      return { profile: null, error: { kind: 'signed-out', message: 'Please sign in first.' } };
    }
    const ref = this.childrenRef(uid);
    if (!ref) {
      return {
        profile: null,
        error: { kind: 'unconfigured', message: 'Firestore is not configured.' },
      };
    }
    if (!(CHILD_SLOT_IDS as readonly string[]).includes(childId)) {
      return { profile: null, error: childNotFound() };
    }
    const snapshot = await getDoc(doc(ref, childId));
    if (!snapshot.exists()) {
      return { profile: null, error: childNotFound() };
    }
    return { profile: toChildProfile(snapshot), error: null };
  }

  async createChild(input: CreateChildInput): Promise<CreateChildResult> {
    const uid = this.ownerUid();
    if (!uid) {
      return { profile: null, error: { kind: 'signed-out', message: 'Please sign in first.' } };
    }
    const ref = this.childrenRef(uid);
    if (!ref) {
      return {
        profile: null,
        error: { kind: 'unconfigured', message: 'Firestore is not configured.' },
      };
    }

    let selectedSlot: ChildSlotId | null = null;
    for (const slot of CHILD_SLOT_IDS) {
      const snapshot = await getDoc(doc(ref, slot));
      if (!snapshot.exists()) {
        selectedSlot = slot;
        break;
      }
    }
    if (!selectedSlot) {
      return {
        profile: null,
        error: {
          kind: 'limit-reached',
          message: 'A parent can have at most three child profiles.',
        },
      };
    }

    const now = Date.now();
    const profile: ChildProfile = {
      childId: selectedSlot,
      nickname: input.nickname,
      avatarId: input.avatarId as ChildProfile['avatarId'],
      ageBand: input.ageBand as ChildProfile['ageBand'],
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(ref, selectedSlot), profile);
    return { profile, error: null };
  }

  async deleteChild(childId: string): Promise<DeleteChildResult> {
    const uid = this.ownerUid();
    if (!uid) {
      return { error: { kind: 'signed-out', message: 'Please sign in first.' } };
    }
    const ref = this.childrenRef(uid);
    if (!ref) {
      return { error: { kind: 'unconfigured', message: 'Firestore is not configured.' } };
    }
    if (!(CHILD_SLOT_IDS as readonly string[]).includes(childId)) {
      return { error: childNotFound() };
    }
    await deleteDoc(doc(ref, childId));
    return { error: null };
  }
}

export const firestoreParentProvider = new FirestoreParentProvider();
