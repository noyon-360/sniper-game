import { describe, expect, it } from "vitest";
import {
  addDetection,
  detectionLabel,
  glintRate,
  INITIAL_DETECTION,
  isCompromised,
  shotDetection,
  stepDetection,
  type DetectionProfile,
} from "./detection";

const p: DetectionProfile = {
  suppressed: false,
  noise: 50,
  scopeGlint: 0.4,
  sunGlint: true,
  multiplier: 1,
};

describe("detection", () => {
  it("a loud shot adds 20%, a suppressed one 8%, scaled by noise", () => {
    expect(shotDetection(p)).toBe(20);
    expect(shotDetection({ ...p, suppressed: true })).toBe(8);
    expect(shotDetection({ ...p, suppressed: true, noise: 25 })).toBe(4);
    expect(shotDetection({ ...p, multiplier: 0.7 })).toBeCloseTo(14);
  });

  it("glint builds only at ≥ 8x with sun", () => {
    expect(glintRate(p, 8)).toBeCloseTo(0.3);
    expect(glintRate(p, 4)).toBe(0);
    expect(glintRate({ ...p, sunGlint: false }, 12)).toBe(0);
    expect(glintRate({ ...p, scopeGlint: 0 }, 8)).toBe(0);
  });

  it("decays slowly after a quiet period and never goes below 0", () => {
    let s = addDetection(INITIAL_DETECTION, 20, 0);
    s = stepDetection(s, 1, 1, { ...p, sunGlint: false }, 8);
    expect(s.level).toBe(20); // within the delay
    s = stepDetection(s, 2, 5, { ...p, sunGlint: false }, 8);
    expect(s.level).toBeCloseTo(19);
    for (let t = 6; t < 100; t++) s = stepDetection(s, 1, t, { ...p, sunGlint: false }, 8);
    expect(s.level).toBe(0);
  });

  it("caps at 100 and reports compromise", () => {
    let s = INITIAL_DETECTION;
    for (let i = 0; i < 6; i++) s = addDetection(s, 20, i);
    expect(s.level).toBe(100);
    expect(isCompromised(s)).toBe(true);
  });

  it("labels the level", () => {
    expect(detectionLabel(10)).toBe("Low");
    expect(detectionLabel(45)).toBe("Medium");
    expect(detectionLabel(70)).toBe("High");
    expect(detectionLabel(95)).toBe("Critical");
  });
});
