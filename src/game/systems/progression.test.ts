import { describe, expect, it } from "vitest";
import { RANKS } from "@/game/data/progression";
import {
  levelForXp,
  levelProgress,
  rankForLevel,
  skillPointsAvailable,
  xpToReachLevel,
} from "./progression";

describe("xpToReachLevel", () => {
  it("starts at 0 and follows round(300 · n^1.4)", () => {
    expect(xpToReachLevel(1)).toBe(0);
    expect(xpToReachLevel(2)).toBe(300);
    expect(xpToReachLevel(3)).toBe(Math.round(300 * Math.pow(2, 1.4)));
  });

  it("is strictly increasing", () => {
    for (let l = 1; l < 100; l++) expect(xpToReachLevel(l + 1)).toBeGreaterThan(xpToReachLevel(l));
  });
});

describe("levelForXp", () => {
  it("maps XP thresholds to levels", () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(299)).toBe(1);
    expect(levelForXp(300)).toBe(2);
    expect(levelForXp(xpToReachLevel(13))).toBe(13);
    expect(levelForXp(xpToReachLevel(13) - 1)).toBe(12);
  });

  it("caps at the max level", () => {
    expect(levelForXp(Number.MAX_SAFE_INTEGER, 50)).toBe(50);
  });
});

describe("levelProgress", () => {
  it("reports progress within the current level", () => {
    expect(levelProgress(450)).toEqual({
      level: 2,
      current: 150,
      required: xpToReachLevel(3) - 300,
    });
  });

  it("reports zero requirement at max level", () => {
    expect(levelProgress(Number.MAX_SAFE_INTEGER, 10)).toEqual({
      level: 10,
      current: 0,
      required: 0,
    });
  });
});

describe("skillPointsAvailable", () => {
  it("grants one point per level gained, minus spent", () => {
    expect(skillPointsAvailable(1, 0)).toBe(0);
    expect(skillPointsAvailable(13, 10)).toBe(2);
    expect(skillPointsAvailable(3, 5)).toBe(0);
  });
});

describe("rankForLevel", () => {
  it("picks the highest rank reached", () => {
    expect(rankForLevel(1, RANKS).title).toBe("Recruit");
    expect(rankForLevel(12, RANKS).title).toBe("Sharpshooter");
    expect(rankForLevel(99, RANKS).title).toBe("Phantom");
  });
});
