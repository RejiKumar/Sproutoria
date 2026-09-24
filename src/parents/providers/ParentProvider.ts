import type { ChildProfile, NewChildProfileInput } from '@/parents/types/profile';

export type ParentErrorKind =
  | 'unconfigured'
  | 'signed-out'
  | 'not-found'
  | 'limit-reached'
  | 'validation'
  | 'conflict'
  | 'unknown';

export interface ParentError {
  kind: ParentErrorKind;
  message: string;
}

export interface CreateChildResult {
  profile: ChildProfile | null;
  error: ParentError | null;
}

export interface DeleteChildResult {
  error: ParentError | null;
}

export interface GetChildResult {
  profile: ChildProfile | null;
  error: ParentError | null;
}

export interface ParentProvider {
  getParent(): Promise<{ uid: string } | null>;
  listChildren(): Promise<ChildProfile[]>;
  getChild(childId: string): Promise<GetChildResult>;
  createChild(input: NewChildProfileInput): Promise<CreateChildResult>;
  deleteChild(childId: string): Promise<DeleteChildResult>;
}
