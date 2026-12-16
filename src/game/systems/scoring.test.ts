import { describe, expect, it } from "vitest";
import { computeScore, FAILURE_XP, ratingFor } from "./scoring";

const base = {
  success: true,
  reward: { xp: 500, cash: 1200 },
  detection: 50,
  markedCorrect: false,
  timeUsedS: 250,
  firstShotHit: false,
};

describe("computeScore", () => {
  it("success pays the base XP and the mission cash", () => {
    expect(computeScore(base)).toMatchObject({ xp: 500, cash: 1200, rating: "C" });
  });

  it("adds every bonus for a perfect run (S rank)", () => {
    const s = computeScore({
      ...base,
      detection: 10,
      markedCorrect: true,
      timeUsedS: 95,
      firstShotHit: true,
    });
    expect(s.xp).toBe(500 + 300 + 150 + 200 + 100);
    expect(s.rating).toBe("S");
    expect(s.lines.map((l) => l.label)).toEqual([
      "Target eliminated",
      "Undetected",
      "Target marked",
      "Under 2:00",
      "First-shot hit",
    ]);
  });

  it("time bonus: under 3:00 is +100, under 2:00 is +200 (not both)", () => {
    expect(computeScore({ ...base, timeUsedS: 170 }).xp).toBe(600);
    expect(computeScore({ ...base, timeUsedS: 110 }).xp).toBe(700);
  });

  it("failure gives 50 XP consolation and no cash", () => {
    const s = computeScore({ ...base, success: false, detection: 0, firstShotHit: true });
    expect(s).toMatchObject({ xp: FAILURE_XP, cash: 0 });
  });
});

describe("ratingFor", () => {
  it("uses the spec thresholds", () => {
    expect(ratingFor(1000)).toBe("S");
    expect(ratingFor(999)).toBe("A");
    expect(ratingFor(800)).toBe("A");
    expect(ratingFor(600)).toBe("B");
    expect(ratingFor(599)).toBe("C");
  });
});
