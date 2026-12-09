import type { TimingSnapshot } from '@/game/types';

export function createTiming(startedAt: number, limitSeconds: number, now: number): TimingSnapshot {
  const elapsed = Math.max(0, now - startedAt);
  const limitMs = limitSeconds * 1000;
  return {
    elapsed,
    remaining: Math.max(0, limitMs - elapsed),
    overtime: elapsed > limitMs,
  };
}

export function isOvertime(timing: TimingSnapshot): boolean {
  return timing.overtime;
}
