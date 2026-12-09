import type { AvatarId } from '@/parents/types/profile';
import { AVATAR_IDS } from '@/parents/types/profile';

export interface AvatarMeta {
  id: AvatarId;
  label: string;
  initial: string;
}

const AVATAR_LABELS: Record<AvatarId, { label: string; initial: string }> = {
  'sprout-flower': { label: 'Flower', initial: 'F' },
  'sprout-ladybug': { label: 'Ladybug', initial: 'L' },
  'sprout-sun': { label: 'Sun', initial: 'S' },
  'sprout-caterpillar': { label: 'Caterpillar', initial: 'C' },
  'sprout-leaf': { label: 'Leaf', initial: 'L' },
  'sprout-raindrop': { label: 'Raindrop', initial: 'R' },
};

const FALLBACK_AVATAR_META: AvatarMeta = { id: 'sprout-flower', label: 'Buddy', initial: 'B' };

export const AVATAR_META: readonly AvatarMeta[] = AVATAR_IDS.map((id) => ({
  id,
  ...AVATAR_LABELS[id],
}));

export function avatarMeta(avatarId: string): AvatarMeta {
  return AVATAR_META.find((meta) => meta.id === avatarId) ?? FALLBACK_AVATAR_META;
}
