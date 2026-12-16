import type { Rank } from "@/game/data/types";

/**
 * Cumulative XP needed to reach `level` (MVP_PROMPT §6.11: round(300 · n^1.4)).
 * We read n as "levels gained", so level 1 starts at 0 XP and level 2 needs 300.
 */
export function xpToReachLevel(level: number): number {
  return level <= 1 ? 0 : Math.round(300 * Math.pow(level - 1, 1.4));
}

export function levelForXp(xp: number, maxLevel = 100): number {
  let level = 1;
  while (level < maxLevel && xp >= xpToReachLevel(level + 1)) level++;
  return level;
}

export interface LevelProgress {
  level: number;
  /** XP earned inside the current level. */
  current: number;
  /** XP the current level needs in total (0 at max level). */
  required: number;
}

export function levelProgress(xp: number, maxLevel = 100): LevelProgress {
  const level = levelForXp(xp, maxLevel);
  if (level >= maxLevel) return { level, current: 0, required: 0 };
  const floor = xpToReachLevel(level);
  return { level, current: xp - floor, required: xpToReachLevel(level + 1) - floor };
}

/** One skill point per level gained. */
export function skillPointsAvailable(level: number, spent: number): number {
  return Math.max(0, level - 1 - spent);
}

export function rankForLevel(level: number, ranks: readonly Rank[]): Rank {
  let rank = ranks[0];
  for (const r of ranks) if (level >= r.minLevel) rank = r;
  return rank;
}
