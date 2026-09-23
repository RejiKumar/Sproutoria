import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/auth/store';
import { firestoreParentProvider } from '@/parents/providers/FirestoreParentProvider';
import { useParentStore } from '@/parents/store';
import type { NewChildProfileInput } from '@/parents/types/profile';

export const childProfilesQueryKey = (uid: string | null) =>
  ['child-profiles', uid ?? 'anonymous'] as const;

export function useParentUid(): string | null {
  return useAuthStore((s) => (s.status === 'signedIn' ? s.uid : null));
}

export function useChildProfiles() {
  const uid = useParentUid();
  return useQuery({
    queryKey: childProfilesQueryKey(uid),
    queryFn: () => firestoreParentProvider.listChildren(),
    enabled: uid !== null,
  });
}

export function useCreateChild() {
  const uid = useParentUid();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewChildProfileInput) => firestoreParentProvider.createChild(input),
    onSuccess: (result) => {
      if (!result.error) {
        void queryClient.invalidateQueries({ queryKey: childProfilesQueryKey(uid) });
      }
    },
  });
}

export function useDeleteChild() {
  const uid = useParentUid();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (childId: string) => firestoreParentProvider.deleteChild(childId),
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
