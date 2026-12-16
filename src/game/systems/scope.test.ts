import { describe, expect, it } from "vitest";
import { applyLook, fovForZoom, stepZoomIndex, zoomSteps } from "./scope";

describe("zoomSteps", () => {
  it("spreads stops evenly between min and max", () => {
    expect(zoomSteps([4, 8])).toEqual([4, 5, 6, 7, 8]);
    expect(zoomSteps([1, 2])).toEqual([1, 1.25, 1.5, 1.75, 2]);
  });

  it("handles missing or single levels", () => {
    expect(zoomSteps(undefined)).toEqual([1]);
    expect(zoomSteps([6])).toEqual([6]);
  });
});

describe("fovForZoom", () => {
  it("divides the base FOV by zoom", () => {
    expect(fovForZoom(1)).toBe(60);
    expect(fovForZoom(8)).toBe(7.5);
  });
});

describe("stepZoomIndex", () => {
  it("clamps to the available stops", () => {
    expect(stepZoomIndex(0, -1, 5)).toBe(0);
    expect(stepZoomIndex(4, 1, 5)).toBe(4);
    expect(stepZoomIndex(2, 1, 5)).toBe(3);
  });
});

describe("applyLook", () => {
  const limits = { yawCenter: 0, yawRange: 1, pitchMin: -0.2, pitchMax: 0.3 };

  it("turns left when the mouse moves left and scales by 1/zoom", () => {
    const a = applyLook({ yaw: 0, pitch: 0 }, -10, 0, 0.01, 1, limits);
    const b = applyLook({ yaw: 0, pitch: 0 }, -10, 0, 0.01, 4, limits);
    expect(a.yaw).toBeCloseTo(0.1);
    expect(b.yaw).toBeCloseTo(0.025);
  });

  it("looks up when the mouse moves up", () => {
    expect(applyLook({ yaw: 0, pitch: 0 }, 0, -10, 0.01, 1, limits).pitch).toBeCloseTo(0.1);
  });

  it("clamps yaw and pitch to the limits", () => {
    const r = applyLook({ yaw: 0, pitch: 0 }, -1e6, 1e6, 0.01, 1, limits);
    expect(r.yaw).toBe(1);
    expect(r.pitch).toBe(-0.2);
  });
});
