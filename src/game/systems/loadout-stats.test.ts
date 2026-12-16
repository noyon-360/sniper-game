import { describe, expect, it } from "vitest";
import { DEFAULT_PARTS, PARTS, getPart, resolveParts } from "@/game/data/parts";
import { BASE_RIFLE_STATS } from "@/game/data/progression";
import type { Part } from "@/game/data/types";
import { computeRifleStats, isPartUnlocked, modSummary } from "./loadout-stats";

const part = (mods: Part["mods"], unlockLevel = 1): Part => ({
  id: "test",
  slot: "stock",
  name: "Test",
  tag: "T",
  description: "",
  cost: 0,
  unlockLevel,
  mods,
});

describe("computeRifleStats", () => {
  it("returns base stats with no parts", () => {
    expect(computeRifleStats(BASE_RIFLE_STATS, [])).toEqual(BASE_RIFLE_STATS);
  });

  it("adds part mods to base stats", () => {
    const stats = computeRifleStats(BASE_RIFLE_STATS, [
      part({ stability: 8, weight: 4 }),
      part({ stability: 10 }),
    ]);
    expect(stats.stability).toBe(78);
    expect(stats.weight).toBe(54);
    expect(stats.damage).toBe(70);
  });

  it("clamps every stat to 0–100", () => {
    const stats = computeRifleStats(BASE_RIFLE_STATS, [part({ accuracy: 80, noise: -90 })]);
    expect(stats.accuracy).toBe(100);
    expect(stats.noise).toBe(0);
  });

  it("does not mutate the base stats", () => {
    const base = { ...BASE_RIFLE_STATS };
    computeRifleStats(base, [part({ damage: 10 })]);
    expect(base).toEqual(BASE_RIFLE_STATS);
  });

  it("computes the default loadout (matches the Figma damage/accuracy/range)", () => {
    const parts = Object.values(resolveParts(DEFAULT_PARTS));
    expect(computeRifleStats(BASE_RIFLE_STATS, parts)).toEqual({
      damage: 72,
      accuracy: 85,
      range: 78,
      stability: 78,
      noise: 25,
      weight: 59,
    });
  });
});

describe("isPartUnlocked", () => {
  it("unlocks at or above the part's unlock level", () => {
    expect(isPartUnlocked(part({}, 13), 12)).toBe(false);
    expect(isPartUnlocked(part({}, 13), 13)).toBe(true);
    expect(isPartUnlocked(part({}, 13), 20)).toBe(true);
  });

  it("locks the 12x scope until level 13", () => {
    const scope12 = getPart("scope-12x") as Part;
    expect(isPartUnlocked(scope12, 12)).toBe(false);
    expect(isPartUnlocked(scope12, 13)).toBe(true);
  });
});

describe("modSummary", () => {
  it("names the largest non-weight change with its sign", () => {
    expect(modSummary({ noise: -25, range: -5 })).toBe("- NOISE");
    expect(modSummary({ stability: 8, weight: 4 })).toBe("+ STAB");
    expect(modSummary({ range: 7, glint: 0.4 })).toBe("+ RNG");
  });

  it("returns a dash for parts without stat changes", () => {
    expect(modSummary({})).toBe("—");
    expect(modSummary({ weight: 3 })).toBe("—");
  });
});

describe("resolveParts", () => {
  it("falls back to defaults for unknown or wrong-slot ids", () => {
    const parts = resolveParts({ scope: "does-not-exist", muzzle: "scope-8x" });
    expect(parts.scope.id).toBe(DEFAULT_PARTS.scope);
    expect(parts.muzzle.id).toBe(DEFAULT_PARTS.muzzle);
  });

  it("keeps valid ids", () => {
    expect(resolveParts({ scope: "scope-iron" }).scope.id).toBe("scope-iron");
  });
});

describe("parts data", () => {
  it("has unique ids", () => {
    const ids = PARTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("default loadout parts exist, sit in the right slot and are unlocked at level 1", () => {
    for (const [slot, id] of Object.entries(DEFAULT_PARTS)) {
      const p = getPart(id);
      expect(p?.slot).toBe(slot);
      expect(p && isPartUnlocked(p, 1)).toBe(true);
    }
  });
});
