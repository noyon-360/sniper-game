import type { Part, RifleStatKey, RifleStats, StatMods } from "@/game/data/types";

export const RIFLE_STAT_KEYS: readonly RifleStatKey[] = [
  "damage",
  "accuracy",
  "range",
  "stability",
  "noise",
  "weight",
];

const clamp = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v));

/** Final stats = base + sum of part mods, each clamped to 0–100. */
export function computeRifleStats(base: Readonly<RifleStats>, parts: readonly Part[]): RifleStats {
  const out = { ...base };
  for (const part of parts) {
    for (const key of RIFLE_STAT_KEYS) {
      out[key] += part.mods[key] ?? 0;
    }
  }
  for (const key of RIFLE_STAT_KEYS) out[key] = clamp(out[key]);
  return out;
}

export function isPartUnlocked(part: Pick<Part, "unlockLevel">, level: number): boolean {
  return level >= part.unlockLevel;
}

const STAT_ABBREV: Record<RifleStatKey, string> = {
  damage: "DMG",
  accuracy: "ACC",
  range: "RNG",
  stability: "STAB",
  noise: "NOISE",
  weight: "WT",
};

/**
 * Short hint for the slot list, e.g. "+ RNG" or "- NOISE": the stat with the
 * largest absolute change. Weight is skipped (it's a cost, not the point of a part).
 */
export function modSummary(mods: StatMods): string {
  let best: { key: RifleStatKey; value: number } | null = null;
  for (const key of RIFLE_STAT_KEYS) {
    if (key === "weight") continue;
    const value = mods[key] ?? 0;
    if (value !== 0 && (!best || Math.abs(value) > Math.abs(best.value))) best = { key, value };
  }
  if (!best) return "—";
  return `${best.value > 0 ? "+" : "-"} ${STAT_ABBREV[best.key]}`;
}
