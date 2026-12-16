import { describe, expect, it } from "vitest";
import { BASE_RIFLE_STATS } from "@/game/data/progression";
import { DEFAULT_PARTS, resolveParts } from "@/game/data/parts";
import { BOLT_CYCLE_S, DISPERSION_RAD_MAX, MUZZLE_VELOCITY_MPS } from "@/lib/constants";
import { createRng } from "@/lib/random";
import { computeRifleStats } from "./loadout-stats";
import { applyDispersion, ballisticProfile, canFire } from "./shooting";

describe("ballisticProfile", () => {
  const parts = Object.values(resolveParts(DEFAULT_PARTS));
  const stats = computeRifleStats(BASE_RIFLE_STATS, parts);
  const profile = ballisticProfile(stats, parts);

  it("derives velocity, drag and dispersion from the loadout", () => {
    expect(profile.muzzleVelocity).toBeGreaterThan(MUZZLE_VELOCITY_MPS * 0.95);
    expect(profile.muzzleVelocity).toBeLessThan(MUZZLE_VELOCITY_MPS * 1.1);
    expect(profile.dispersionRad).toBeCloseTo(DISPERSION_RAD_MAX * (1 - stats.accuracy / 100));
    expect(profile.suppressed).toBe(true);
  });

  it("match ammo lowers drag", () => {
    const standard = Object.values(resolveParts({ ...DEFAULT_PARTS, ammo: "ammo-standard" }));
    expect(profile.dragK).toBeLessThan(ballisticProfile(stats, standard).dragK);
  });
});

describe("canFire", () => {
  it("needs ammo and a cycled bolt", () => {
    expect(canFire(10, -Infinity, 5)).toBe(true);
    expect(canFire(10, 10 - BOLT_CYCLE_S / 2, 5)).toBe(false);
    expect(canFire(10, 10 - BOLT_CYCLE_S, 5)).toBe(true);
    expect(canFire(10, -Infinity, 0)).toBe(false);
  });
});

describe("applyDispersion", () => {
  it("keeps a unit vector, is seeded, and spreads by about sigma", () => {
    const dir: [number, number, number] = [0, 0, -1];
    const a = applyDispersion(dir, 0.001, createRng(1));
    expect(Math.hypot(...a)).toBeCloseTo(1, 9);
    expect(a).toEqual(applyDispersion(dir, 0.001, createRng(1)));
    expect(applyDispersion(dir, 0, createRng(1))).toEqual(dir);
    const rng = createRng(7);
    let sum = 0;
    const n = 2000;
    for (let i = 0; i < n; i++) sum += applyDispersion(dir, 0.001, rng)[0] ** 2;
    expect(Math.sqrt(sum / n)).toBeGreaterThan(0.0009);
    expect(Math.sqrt(sum / n)).toBeLessThan(0.0011);
  });
});
