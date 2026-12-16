import { describe, expect, it } from "vitest";
import { describeTarget, generateCrowd, matchesDescription, targetTraits } from "./target";

describe("generateCrowd", () => {
  it("has exactly one person matching the full description, for 500 seeds", () => {
    for (let seed = 0; seed < 500; seed++) {
      const { appearances, targetIndex, description } = generateCrowd(seed, 40);
      const matches = appearances.flatMap((a, i) =>
        matchesDescription(a, description) ? [i] : [],
      );
      expect(matches).toEqual([targetIndex]);
    }
  });

  it("includes decoys that share two of the three traits", () => {
    for (let seed = 0; seed < 100; seed++) {
      const { appearances, targetIndex, description: d } = generateCrowd(seed, 40);
      const nearMisses = appearances.filter((a, i) => {
        if (i === targetIndex) return false;
        const acc =
          d.accessory.kind === "hat" ? a.hat === d.accessory.value : a.scarf === d.accessory.value;
        return [a.coat === d.coat, acc, a.carry === d.carry].filter(Boolean).length === 2;
      });
      expect(nearMisses.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("is reproducible for a seed", () => {
    expect(generateCrowd(77, 40)).toEqual(generateCrowd(77, 40));
    expect(generateCrowd(77, 40)).not.toEqual(generateCrowd(78, 40));
  });

  it("varies appearance within the spec ranges", () => {
    const { appearances } = generateCrowd(5, 40);
    for (const a of appearances) {
      expect(a.height).toBeGreaterThanOrEqual(0.95);
      expect(a.height).toBeLessThan(1.08);
    }
    expect(new Set(appearances.map((a) => a.coat)).size).toBeGreaterThan(3);
  });

  it("describes the target in words", () => {
    const d = {
      coat: "grey",
      accessory: { kind: "scarf", value: "red" },
      carry: "briefcase",
    } as const;
    expect(describeTarget(d)).toBe("Grey coat · red scarf · briefcase");
    expect(targetTraits(d).map((t) => t.kind)).toEqual(["coat", "scarf", "carry"]);
  });
});
