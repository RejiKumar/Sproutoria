import {
  isAgeBand,
  isAvatarId,
  MAX_CHILDREN,
  NICKNAME_MAX_LENGTH,
  type AgeBand,
  type AvatarId,
  type NewChildProfileInput,
} from '@/parents/types/profile';

export type ProfileField = 'nickname' | 'avatarId' | 'ageBand';

export interface ProfileFieldError {
  field: ProfileField;
  message: string;
}

export type ChildProfileValidationResult =
  | { ok: true; input: { nickname: string; avatarId: AvatarId; ageBand: AgeBand } }
  | { ok: false; errors: ProfileFieldError[] };

export function validateChildProfile(raw: NewChildProfileInput): ChildProfileValidationResult {
  const errors: ProfileFieldError[] = [];

  const nickname = raw.nickname.trim();
  if (!nickname) {
    errors.push({ field: 'nickname', message: 'Nickname is required.' });
  } else if (nickname.length > NICKNAME_MAX_LENGTH) {
    errors.push({
      field: 'nickname',
      message: `Nickname must be ${NICKNAME_MAX_LENGTH} characters or fewer.`,
    });
  }

  if (!isAvatarId(raw.avatarId)) {
    errors.push({ field: 'avatarId', message: 'Please choose an avatar.' });
  }

  if (!isAgeBand(raw.ageBand)) {
    errors.push({ field: 'ageBand', message: 'Please choose an age band.' });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    input: { nickname, avatarId: raw.avatarId as AvatarId, ageBand: raw.ageBand as AgeBand },
  };
}

export function canAddChild(existingCount: number): boolean {
  return existingCount < MAX_CHILDREN;
}

export function childCapReached(existingCount: number): string {
  return `A parent can have at most ${MAX_CHILDREN} child profiles.`;
}
