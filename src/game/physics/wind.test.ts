import { describe, expect, it } from "vitest";
import {
  DIR_WOBBLE_RAD,
  GUST_RANGE,
  createWind,
  sampleWind,
  windEstimate,
  windFromDeg,
  windFromLabel,
} from "./wind";

describe("wind model", () => {
  it("stays within the configured speed and direction bounds", () => {
    for (let seed = 0; seed < 50; seed++) {
      const m = createWind(seed, 6);
      for (let t = 0; t < 600; t += 0.5) {
        const w = sampleWind(m, t);
        expect(w.speed).toBeGreaterThanOrEqual(6 * (1 - GUST_RANGE) - 1e-9);
        expect(w.speed).toBeLessThanOrEqual(6 * (1 + GUST_RANGE) + 1e-9);
        expect(Math.abs(w.dirRad - m.baseDirRad)).toBeLessThanOrEqual(DIR_WOBBLE_RAD + 1e-9);
        expect(Math.hypot(w.x, w.z)).toBeCloseTo(w.speed, 9);
      }
    }
  });

  it("is reproducible: same seed gives the same series", () => {
    const a = createWind(42, 6);
    const b = createWind(42, 6);
    const c = createWind(43, 6);
    const series = (m: typeof a) => [0, 3, 17, 90].map((t) => sampleWind(m, t));
    expect(series(a)).toEqual(series(b));
    expect(series(a)).not.toEqual(series(c));
  });

  it("is mostly a crosswind", () => {
    for (let seed = 0; seed < 50; seed++) {
      const { baseDirRad } = createWind(seed, 6);
      expect(Math.abs(Math.cos(baseDirRad))).toBeGreaterThan(Math.cos((20 * Math.PI) / 180) - 1e-9);
    }
  });

  it("reports where the wind comes from", () => {
    expect(windFromDeg({ x: 5, z: 0 })).toBeCloseTo(270);
    expect(windFromLabel(windFromDeg({ x: 5, z: 0 }))).toBe("left");
    expect(windFromLabel(windFromDeg({ x: -5, z: 0 }))).toBe("right");
    expect(windFromLabel(windFromDeg({ x: 0, z: 5 }))).toBe("ahead");
    expect(windFromLabel(windFromDeg({ x: 0, z: -5 }))).toBe("behind");
  });

  it("rounds the readout without a wind meter", () => {
    expect(windEstimate(6.24, false)).toBe(6);
    expect(windEstimate(6.24, true)).toBe(6.2);
  });
});
