export type {
  ParentProvider,
  CreateChildResult,
  DeleteChildResult,
  GetChildResult,
  ParentError,
} from '@/parents/providers/ParentProvider';
export {
  childProfilesQueryKey,
  useChildProfiles,
  useCreateChild,
  useDeleteChild,
  useActiveChild,
  useParentUid,
} from '@/parents/hooks';
export { useParentStore, selectActiveChildId } from '@/parents/store';
export { useOffline } from '@/parents/connectivity';
export { mapFirestoreError, isOfflineError } from '@/parents/errors';
export {
  validateChildProfile,
  canAddChild,
  childCapReached,
  type ChildProfileValidationResult,
  type ProfileFieldError,
} from '@/parents/validation';
export {
  AGE_BANDS,
  AVATAR_IDS,
  MAX_CHILDREN,
  CHILD_SLOT_IDS,
  NICKNAME_MAX_LENGTH,
  isAgeBand,
  isAvatarId,
  type AgeBand,
  type AvatarId,
  type ChildProfile,
  type ChildSlotId,
  type NewChildProfileInput,
} from '@/parents/types/profile';
