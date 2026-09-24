export type AccessState = 'owned' | 'locked';

export function resolveAccess(itemId: string, owned: readonly string[]): AccessState {
  return owned.includes(itemId) ? 'owned' : 'locked';
}

export function isEntitled(itemId: string, owned: readonly string[]): boolean {
  return owned.includes(itemId);
}
