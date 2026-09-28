/**
 * Re-export kept so existing imports keep working. The rule itself now lives in
 * `@/progression/levelGate` alongside the free/gated split, so there is exactly one
 * source of truth for whether a level may start.
 */
export {
  levelIsAccessible,
  levelIsUnlocked,
  totalLevelCount,
  unlockedLevelCount,
} from '@/progression/levelGate';
