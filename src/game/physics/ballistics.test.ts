import { describe, expect, it } from "vitest";
import { BASE_DRAG, BALLISTICS_DT_S } from "@/lib/constants";
import {
  hitTarget,
  shotMetrics,
  simulateShot,
  type CapsuleTarget,
  type ShotParams,
} from "./ballistics";

const base: ShotParams = {
  origin: [0, 10, 0],
  direction: [0, 0, -1],
  muzzleVelocity: 850,
  dragK: BASE_DRAG,
  wind: [0, 0, 0],
};

const at = (range: number, p: Partial<ShotParams> = {}) =>
  simulateShot({ ...base, maxRange: range, ...p });

describe("simulateShot", () => {
  it("drops but does not drift with no wind", () => {
    const r = at(300);
    expect(r.endReason).toBe("range");
    const m = shotMetrics(base.origin, base.direction, r.end);
    expect(m.dropM).toBeGreaterThan(0.3);
    expect(Math.abs(m.driftM)).toBeLessThan(1e-9);
  });

  it("drifts right in a wind from the left (+X), left in a wind from the right", () => {
    const fromLeft = shotMetrics(base.origin, base.direction, at(300, { wind: [18, 0, 0] }).end);
    const fromRight = shotMetrics(base.origin, base.direction, at(300, { wind: [-18, 0, 0] }).end);
    expect(fromLeft.driftM).toBeGreaterThan(0.1);
    expect(fromRight.driftM).toBeLessThan(-0.1);
    expect(fromLeft.driftM).toBeCloseTo(-fromRight.driftM, 6);
  });

  it("drop and drift grow with distance", () => {
    const ranges = [100, 200, 300, 450];
    const ms = ranges.map((d) =>
      shotMetrics(base.origin, base.direction, at(d, { wind: [18, 0, 0] }).end),
    );
    for (let i = 1; i < ms.length; i++) {
      expect(ms[i].dropM).toBeGreaterThan(ms[i - 1].dropM);
      expect(ms[i].driftM).toBeGreaterThan(ms[i - 1].driftM);
    }
  });

  it("drop at 300 m is noticeable but fair (between 0.4 and 1.5 m)", () => {
    const m = shotMetrics(base.origin, base.direction, at(300).end);
    expect(m.dropM).toBeGreaterThan(0.4);
    expect(m.dropM).toBeLessThan(1.5);
  });

  it("drag slows the bullet over time", () => {
    const r = at(300);
    expect(r.flightTime).toBeGreaterThan(300 / 850);
  });

  it("is deterministic for the same inputs", () => {
    expect(at(400, { wind: [5, 0, 2] })).toEqual(at(400, { wind: [5, 0, 2] }));
  });

  it("uses the fixed timestep", () => {
    const r = at(200);
    expect(r.pathDt).toBeCloseTo(BALLISTICS_DT_S * 4);
    expect(r.flightTime / BALLISTICS_DT_S).toBeCloseTo(
      Math.round(r.flightTime / BALLISTICS_DT_S),
      6,
    );
  });

  it("stops on terrain", () => {
    const r = simulateShot({ ...base, direction: [0, -0.05, -1], heightAt: () => 0 });
    expect(r.endReason).toBe("terrain");
    expect(r.hit).toEqual({ kind: "terrain" });
    expect(r.end[1]).toBeCloseTo(0, 1);
  });

  it("stops after the max flight time", () => {
    const r = simulateShot({ ...base, direction: [0, 1, 0], maxTime: 1 });
    expect(r.endReason).toBe("time");
    expect(r.flightTime).toBeCloseTo(1, 2);
  });

  it("hits a person in the expected zone", () => {
    const person: CapsuleTarget = {
      id: "npc-1",
      x: 0,
      y: 0,
      z: -200,
      height: 1.8,
      radius: 0.3,
      headRadius: 0.12,
    };
    const shoot = (aimY: number) =>
      simulateShot({
        ...base,
        origin: [0, aimY, 0],
        wind: [0, 0, 0],
        dragK: 0,
        muzzleVelocity: 2000,
        targets: [person],
      }).hit;
    // Flat-fire at 2000 m/s drops ~5 cm over 200 m.
    expect(shoot(1.75)).toEqual({ kind: "target", id: "npc-1", zone: "head" });
    expect(shoot(1.3)).toEqual({ kind: "target", id: "npc-1", zone: "torso" });
    expect(shoot(0.6)).toEqual({ kind: "target", id: "npc-1", zone: "legs" });
    expect(
      simulateShot({
        ...base,
        origin: [1, 1.3, 0],
        dragK: 0,
        muzzleVelocity: 2000,
        targets: [person],
        maxRange: 300,
      }).hit,
    ).toBeNull();
  });
});

describe("hitTarget", () => {
  const person: CapsuleTarget = {
    id: "a",
    x: 0,
    y: 0,
    z: 0,
    height: 1.8,
    radius: 0.3,
    headRadius: 0.12,
  };
  it("misses a segment that passes beside the body", () => {
    expect(hitTarget([0.5, 1, 1], [0.5, 1, -1], person)).toBeNull();
  });
  it("hits a segment through the torso", () => {
    expect(hitTarget([0.1, 1.2, 1], [0.1, 1.2, -1], person)?.zone).toBe("torso");
  });
});

describe("shotMetrics", () => {
  it("measures drop below and drift right of the aim line in mils", () => {
    const m = shotMetrics([0, 0, 0], [0, 0, -1], [0.3, -0.6, -300]);
    expect(m.along).toBeCloseTo(300);
    expect(m.dropM).toBeCloseTo(0.6);
    expect(m.driftM).toBeCloseTo(0.3);
    expect(m.dropMil).toBeCloseTo(2);
    expect(m.driftMil).toBeCloseTo(1);
  });
});
