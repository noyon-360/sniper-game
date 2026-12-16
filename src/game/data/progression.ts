import type { Rank, RifleStats, SkillBranch } from "./types";

/** Base rifle stats before parts (MVP_PROMPT §5). */
export const BASE_RIFLE_STATS: Readonly<RifleStats> = {
  damage: 70,
  accuracy: 70,
  range: 70,
  stability: 60,
  noise: 50,
  weight: 50,
};

export const RANKS: readonly Rank[] = [
  { minLevel: 1, title: "Recruit" },
  { minLevel: 4, title: "Marksman" },
  { minLevel: 8, title: "Sharpshooter" },
  { minLevel: 15, title: "Ghost" },
  { minLevel: 25, title: "Phantom" },
];

export const MAX_LEVEL = 100;

/** Skill tree branches (display only in the MVP). */
export const SKILL_BRANCHES: readonly SkillBranch[] = [
  { id: "steadiness", name: "Steadiness", tiers: 3 },
  { id: "observation", name: "Observation", tiers: 3 },
  { id: "stealth", name: "Stealth", tiers: 3 },
  { id: "ballistics", name: "Ballistics", tiers: 3 },
];

/** A new profile. Starter parts are the default loadout plus all free parts. */
export const STARTING_PROFILE = {
  xp: 0,
  cash: 2000,
  skillPointsSpent: 0,
} as const;
