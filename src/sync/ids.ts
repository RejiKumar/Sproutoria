/**
 * Generates a collision-resistant operation id for outbox rows. Not
 * cryptographic: ids only need to be stable for idempotent retries, so a
 * timestamp + random suffix is sufficient.
 */
export function newOperationId(): string {
  return `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
