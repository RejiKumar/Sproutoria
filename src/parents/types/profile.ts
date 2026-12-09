export const AGE_BANDS = ['early', 'middle', 'late'] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export const AVATAR_IDS = [
  'sprout-flower',
  'sprout-ladybug',
  'sprout-sun',
  'sprout-caterpillar',
  'sprout-leaf',
  'sprout-raindrop',
] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

export const MAX_CHILDREN = 3;
export const CHILD_SLOT_IDS = ['slot0', 'slot1', 'slot2'] as const;
export type ChildSlotId = (typeof CHILD_SLOT_IDS)[number];

export const NICKNAME_MAX_LENGTH = 24;

export interface ChildProfile {
  childId: string;
  nickname: string;
  avatarId: AvatarId;
  ageBand: AgeBand;
  createdAt: number;
  updatedAt: number;
}

export interface NewChildProfileInput {
  nickname: string;
  avatarId: string;
  ageBand: string;
}

export interface ChildProfileDraft {
  childId: ChildSlotId;
  nickname: string;
  avatarId: AvatarId;
  ageBand: AgeBand;
  createdAt: number;
  updatedAt: number;
}

export function isAgeBand(value: string): value is AgeBand {
  return (AGE_BANDS as readonly string[]).includes(value);
}

export function isAvatarId(value: string): value is AvatarId {
  return (AVATAR_IDS as readonly string[]).includes(value);
}
