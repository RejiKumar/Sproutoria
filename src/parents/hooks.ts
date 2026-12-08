import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuthStore } from '@/auth/store';
import { getRepositories, pullAppChildren, requestAppSync } from '@/sync/runtime';
import { enqueueChildCreate, enqueueChildDelete } from '@/sync/outboxWriters';
import type { ChildProfile, ChildSlotId, NewChildProfileInput } from '@/parents/types/profile';
import { CHILD_SLOT_IDS, MAX_CHILDREN } from '@/parents/types/profile';
import { useParentStore } from '@/parents/store';
import { childCapReached, validateChildProfile } from '@/parents/validation';
import type {
  CreateChildResult,
  DeleteChildResult,
  ParentError,
} from '@/parents/providers/ParentProvider';

export const childProfilesQueryKey = (uid: string | null) =>
  ['child-profiles', uid ?? 'anonymous'] as const;

export function useParentUid(): string | null {
  return useAuthStore((s) => (s.status === 'signedIn' ? s.uid : null));
}

function freeChildSlot(profiles: ChildProfile[]): ChildSlotId | null {
  const used = new Set(profiles.map((profile) => profile.childId));
  const free = CHILD_SLOT_IDS.find((slot) => !used.has(slot));
  return free ?? null;
}

const SIGNED_OUT_ERROR: ParentError = {
  kind: 'signed-out',
  message: 'Sign in to manage children.',
};

/**
 * Child profiles are read from local SQLite (offline-first) and reconciled from
 * the cloud in the background on sign-in; mutations write locally, enqueue an
 * outbox op, and request a non-blocking sync. UI never awaits the network.
 */
export function useChildProfiles() {
  const uid = useParentUid();
  useEffect(() => {
    if (uid) {
      void pullAppChildren(uid);
    }
  }, [uid]);
  return useQuery({
    queryKey: childProfilesQueryKey(uid),
    queryFn: async (): Promise<ChildProfile[]> => {
      const repos = await getRepositories();
      return repos.children.listByParent(uid ?? '');
    },
    enabled: uid !== null,
  });
}

export function useCreateChild() {
  const uid = useParentUid();
  const queryClient = useQueryClient();
  return useMutation<CreateChildResult, unknown, NewChildProfileInput>({
    mutationFn: async (input): Promise<CreateChildResult> => {
      if (!uid) {
        return { profile: null, error: SIGNED_OUT_ERROR };
      }
      const validation = validateChildProfile(input);
      if (!validation.ok) {
        return {
          profile: null,
          error: { kind: 'validation', message: validation.errors[0]?.message ?? 'Invalid input.' },
        };
      }
      const repos = await getRepositories();
      const profiles = await repos.children.listByParent(uid);
      if (profiles.length >= MAX_CHILDREN) {
        return {
          profile: null,
          error: { kind: 'limit-reached', message: childCapReached(MAX_CHILDREN) },
        };
      }
      const slot = freeChildSlot(profiles);
      if (!slot) {
        return {
          profile: null,
          error: { kind: 'limit-reached', message: childCapReached(MAX_CHILDREN) },
        };
      }
      const now = Date.now();
      const profile: ChildProfile = {
        childId: slot,
        nickname: validation.input.nickname,
        avatarId: validation.input.avatarId,
        ageBand: validation.input.ageBand,
        createdAt: now,
        updatedAt: now,
      };
      await repos.children.upsert(profile, uid);
      await enqueueChildCreate(repos, uid, profile);
      requestAppSync();
      return { profile, error: null };
    },
    onSuccess: (result) => {
      if (result.profile) {
        void queryClient.invalidateQueries({ queryKey: childProfilesQueryKey(uid) });
      }
    },
  });
}

export function useDeleteChild() {
  const uid = useParentUid();
  const queryClient = useQueryClient();
  return useMutation<DeleteChildResult, unknown, string>({
    mutationFn: async (childId): Promise<DeleteChildResult> => {
      if (!uid) {
        return { error: SIGNED_OUT_ERROR };
      }
      const repos = await getRepositories();
      const existing = await repos.children.get(childId, uid);
      if (!existing) {
        return { error: { kind: 'not-found', message: 'Child profile no longer exists.' } };
      }
      await repos.children.remove(childId, uid);
      await repos.progression.remove(uid, childId);
      await repos.sessions.removeByChild(uid, childId);
      await enqueueChildDelete(repos, uid, childId);
      if (useParentStore.getState().activeChildId === childId) {
        useParentStore.getState().setActiveChild(null);
      }
      requestAppSync();
      return { error: null };
    },
    onSuccess: (result) => {
      if (!result.error) {
        void queryClient.invalidateQueries({ queryKey: childProfilesQueryKey(uid) });
      }
    },
  });
}

export function useActiveChild() {
  const activeChildId = useParentStore((s) => s.activeChildId);
  const setActiveChild = useParentStore((s) => s.setActiveChild);
  const childrenQuery = useChildProfiles();
  const profile = childrenQuery.data?.find((child) => child.childId === activeChildId) ?? null;
  return { activeChildId, profile, setActiveChild };
}
