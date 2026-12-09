export const CHARACTER_STATES = ['idle', 'celebrate'] as const;

export type CharacterState = (typeof CHARACTER_STATES)[number];

/** Coerces any requested state name into the safe named-state contract. */
export function clampCharacterState(value: string | null | undefined): CharacterState {
  return value === 'celebrate' ? 'celebrate' : 'idle';
}
