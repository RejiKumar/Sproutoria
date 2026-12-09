export function backoffDelay(
  attempt: number,
  options: { baseMs?: number; capMs?: number } = {},
): number {
  const baseMs = options.baseMs ?? 250;
  const capMs = options.capMs ?? 8000;
  if (attempt <= 0) {
    return 0;
  }
  const exponent = Math.min(attempt - 1, 31);
  const delay = baseMs * 2 ** exponent;
  return Math.min(delay, capMs);
}
