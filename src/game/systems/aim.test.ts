import { describe, expect, it } from "vitest";
import { BREATH_PENALTY_S, HOLD_SWAY_MUL } from "@/lib/constants";
import {
  aimOffset,
  aimProfile,
  breathSwayMultiplier,
  FULL_BREATH,
  heartRate,
  stepBreath,
  type BreathState,
} from "./aim";

const input = { rifleStability: 78, rifleWeight: 59, steadiness: 82, stamina: 74, coldEffect: 0.8 };

describe("aimProfile", () => {
  it("is steadier with a steadier rifle and operator", () => {
    const shaky = aimProfile({ ...input, rifleStability: 30, steadiness: 40 });
    const steady = aimProfile(input);
    expect(steady.stability).toBeGreaterThan(shaky.stability);
  });

  it("cold reduces stability; the cold passive offsets part of it", () => {
    const warm = aimProfile({ ...input, coldEffect: 0 }).stability;
    const cold = aimProfile(input).stability;
    const coldWithPassive = aimProfile({ ...input, coldSteadinessBonus: 0.15 }).stability;
    expect(cold).toBeLessThan(warm);
    expect(coldWithPassive).toBeGreaterThan(cold);
  });

  it("holds breath longer with more stamina and a lighter rifle", () => {
    const base = aimProfile(input).maxHoldS;
    expect(aimProfile({ ...input, stamina: 95 }).maxHoldS).toBeGreaterThan(base);
    expect(aimProfile({ ...input, rifleWeight: 90 }).maxHoldS).toBeLessThan(base);
    expect(base).toBeGreaterThan(4);
    expect(base).toBeLessThan(7);
  });
});

describe("breath", () => {
  const run = (s: BreathState, hold: boolean, seconds: number, maxHold = 5) => {
    for (let t = 0; t < seconds; t += 0.01) s = stepBreath(s, hold, 0.01, maxHold);
    return s;
  };

  it("drains while held and recharges when released", () => {
    const held = run(FULL_BREATH, true, 2);
    expect(held.holding).toBe(true);
    expect(held.charge).toBeCloseTo(0.6, 1);
    const rested = run(held, false, 2);
    expect(rested.charge).toBeGreaterThan(held.charge);
    expect(rested.holding).toBe(false);
  });

  it("running out triggers the shaky penalty, then recovers", () => {
    const empty = run(FULL_BREATH, true, 5.2);
    expect(empty.holding).toBe(false);
    expect(empty.penaltyS).toBeGreaterThan(0);
    expect(breathSwayMultiplier(empty)).toBe(2);
    // Still holding Shift: no new hold during the penalty.
    const during = run(empty, true, BREATH_PENALTY_S / 2);
    expect(during.holding).toBe(false);
    const after = run(empty, false, BREATH_PENALTY_S + 0.1);
    expect(after.penaltyS).toBe(0);
    expect(breathSwayMultiplier(after)).toBe(1);
  });

  it("holding breath steadies the reticle", () => {
    const profile = aimProfile(input);
    const held = run(FULL_BREATH, true, 0.5);
    expect(breathSwayMultiplier(held)).toBe(HOLD_SWAY_MUL);
    const peak = (mul: number) => {
      let max = 0;
      for (let t = 0; t < 30; t += 0.05) {
        // bpm 0 isolates sway from the heartbeat kick.
        const o = aimOffset(t, profile, mul, 0);
        max = Math.max(max, Math.hypot(o.yaw, o.pitch));
      }
      return max;
    };
    expect(peak(HOLD_SWAY_MUL)).toBeCloseTo(peak(1) * HOLD_SWAY_MUL, 9);
  });

  it("heart rate stays within 60–100 BPM and rises as breath runs low", () => {
    expect(heartRate(FULL_BREATH)).toBeGreaterThanOrEqual(60);
    expect(heartRate({ charge: 0.1, holding: true, penaltyS: 0 })).toBeGreaterThan(
      heartRate(FULL_BREATH),
    );
    expect(heartRate({ charge: 0, holding: false, penaltyS: 2 }, 1)).toBeLessThanOrEqual(100);
  });
});
