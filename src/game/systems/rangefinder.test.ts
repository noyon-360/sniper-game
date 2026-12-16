import { describe, expect, it } from "vitest";
import { BASE_DRAG, WIND_GAIN } from "@/lib/constants";
import { buildHoldTable, crosswind, predictedImpactMil, rangeAlongRay } from "./rangefinder";

const b = {
  muzzleVelocity: 850,
  dragK: BASE_DRAG,
  windGain: WIND_GAIN,
  dispersionRad: 0,
  suppressed: false,
};

describe("rangeAlongRay", () => {
  it("finds flat ground along a downward ray", () => {
    const r = rangeAlongRay(() => 0, [], [0, 10, 0], [0, -0.1, -0.995]);
    // Ground is hit after travelling 10 m down at 0.1 per unit: ~100 m along the ray.
    expect(r).toBeCloseTo(100, -1);
  });
  it("stops at a person in front of the ground", () => {
    const person = { id: "a", x: 0, y: 0, z: -50, height: 1.8, radius: 0.3, headRadius: 0.12 };
    const r = rangeAlongRay(() => -100, [person], [0, 1.2, 0], [0, 0, -1]);
    expect(r).toBeGreaterThan(49);
    // Measured to the body centreline (within the 0.3 m radius).
    expect(r).toBeLessThanOrEqual(50.01);
  });
  it("returns null into the sky", () => {
    expect(rangeAlongRay(() => 0, [], [0, 10, 0], [0, 1, 0], 300)).toBeNull();
  });
});

describe("hold table", () => {
  const t = buildHoldTable(b);
  it("drop and drift grow with range", () => {
    const near = predictedImpactMil(t, 200, 6);
    const far = predictedImpactMil(t, 450, 6);
    expect(far.y).toBeGreaterThan(near.y);
    expect(far.x).toBeGreaterThan(near.x);
    expect(near.y).toBeGreaterThan(0);
  });
  it("wind from the right drifts left", () => {
    expect(predictedImpactMil(t, 300, -6).x).toBeLessThan(0);
  });
  it("crosswind is the component across the aim line", () => {
    expect(crosswind({ x: 6, z: 0 }, [0, 0, -1])).toBeCloseTo(6);
    expect(crosswind({ x: 0, z: 6 }, [0, 0, -1])).toBeCloseTo(0);
    expect(crosswind({ x: 6, z: 0 }, [1, 0, 0])).toBeCloseTo(0);
  });
});
