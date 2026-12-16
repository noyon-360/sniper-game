import { describe, expect, it } from "vitest";
import { getMission } from "@/game/data/missions";
import { SKILL_BRANCHES } from "@/game/data/progression";
import { simulateShot } from "@/game/physics/ballistics";
import { INITIAL_OUTCOME } from "./mission-rules";
import { bestShot, buildMissionResult, replayPath, type MissionReport } from "./results";
import { computeScore } from "./scoring";
import { xpToReachLevel } from "./progression";
import type { ShotRecord } from "./mission-sim";

const mission = getMission("white-silence");
// Aimed slightly up so the bullet arcs back down to the line at ~330 m.
const r = simulateShot({
  origin: [0, 40, 0],
  direction: [0, 0.0022, -1],
  muzzleVelocity: 870,
  dragK: 0.0004,
  wind: [0, 0, 0],
  maxRange: 330,
});
const hitShot: ShotRecord = {
  path: r.path,
  distanceM: 330,
  flightTimeS: r.flightTime,
  dropMil: 2.2,
  driftMil: -0.6,
  hit: { kind: "target", id: "npc-3", zone: "torso" },
};
const missShot: ShotRecord = { ...hitShot, hit: { kind: "terrain" } };

const report = (over: Partial<MissionReport> = {}): MissionReport => ({
  outcome: { ...INITIAL_OUTCOME, status: "success", firstShotHit: true, shotsFired: 1 },
  detection: 4,
  timeUsedS: 100,
  shots: [hitShot],
  targetId: "npc-3",
  ...over,
});

describe("replayPath", () => {
  it("starts and ends on the line and arcs above it", () => {
    const p = replayPath(r.path);
    expect(p[0]).toEqual({ x: 0, y: 0 });
    expect(p[p.length - 1]).toEqual({ x: 1, y: 0 });
    expect(Math.max(...p.map((q) => q.y))).toBeGreaterThan(0.05);
    expect(p.length).toBeLessThanOrEqual(34);
  });
});

describe("bestShot", () => {
  it("prefers the shot that hit the target", () => {
    expect(bestShot([missShot, hitShot], "npc-3")).toBe(hitShot);
    expect(bestShot([missShot], "npc-3")).toBe(missShot);
    expect(bestShot([], "npc-3")).toBeNull();
  });
});

describe("buildMissionResult", () => {
  it("builds a success with level-up, skill point and unlocks", () => {
    const rep = report();
    const score = computeScore({
      success: true,
      reward: mission.reward,
      detection: rep.detection,
      markedCorrect: true,
      timeUsedS: rep.timeUsedS,
      firstShotHit: true,
    });
    const xpBefore = xpToReachLevel(13) - 100;
    const res = buildMissionResult({
      mission,
      report: rep,
      score,
      xpBefore,
      skillPointsSpent: 0,
      branches: SKILL_BRANCHES,
    });
    expect(res.success).toBe(true);
    expect(res.levelBefore).toBe(12);
    expect(res.levelAfter).toBe(13);
    expect(res.skillPointsGained).toBe(1);
    expect(res.unlocks).toContain("12x Long-range");
    expect(res.tags).toEqual(["Mission complete", "Undetected", `Rating ${score.rating}`]);
    expect(res.summary).toMatch(/One clean shot at 330 m/);
    expect(res.performance.find((p) => p.label === "Accuracy")?.value).toBe("100%");
    expect(res.skillTree.steadiness[0]).toBe("available");
  });

  it("builds a failure with the reason", () => {
    const rep = report({
      outcome: { ...INITIAL_OUTCOME, status: "failed", reason: "wrong-target" },
      shots: [missShot],
    });
    const score = computeScore({
      success: false,
      reward: mission.reward,
      detection: 0,
      markedCorrect: false,
      timeUsedS: 60,
      firstShotHit: false,
    });
    const res = buildMissionResult({
      mission,
      report: rep,
      score,
      xpBefore: 0,
      skillPointsSpent: 0,
      branches: SKILL_BRANCHES,
    });
    expect(res.success).toBe(false);
    expect(res.cashGained).toBe(0);
    expect(res.xpGained).toBe(50);
    expect(res.summary).toMatch(/bystander/);
  });
});
