import { describe, expect, it } from "vitest";
import { createRng, parseSeed } from "./random";

describe("createRng", () => {
  it("produces the same sequence for the same seed", () => {
    const a = createRng(123);
    const b = createRng(123);
    const seqA = Array.from({ length: 50 }, () => a.next());
    const seqB = Array.from({ length: 50 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it("produces different sequences for different seeds", () => {
    expect(createRng(1).next()).not.toEqual(createRng(2).next());
  });

  it("keeps next() in [0, 1) and int() within inclusive bounds", () => {
    const rng = createRng(42);
    for (let i = 0; i < 10_000; i++) {
      const f = rng.next();
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
      const n = rng.int(3, 7);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(7);
    }
  });

  it("shuffle returns a permutation without mutating the input", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = createRng(9).shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...out].sort()).toEqual(input);
  });

  it("pick throws on an empty array", () => {
    expect(() => createRng(1).pick([])).toThrow();
  });
});

describe("parseSeed", () => {
  it("parses numeric strings", () => {
    expect(parseSeed("123")).toBe(123);
  });

  it("falls back to a random unsigned 32-bit seed for bad input", () => {
    const s = parseSeed("abc");
    expect(Number.isInteger(s)).toBe(true);
    expect(s).toBeGreaterThanOrEqual(0);
  });
});
