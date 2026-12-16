import type { MissionResult } from "./types";

/** Placeholder results until the mission loop is connected in M7. */
export const MOCK_RESULT: MissionResult = {
  missionId: "white-silence",
  success: true,
  tags: ["Mission complete", "Undetected", "Rating A"],
  summary: "One clean shot at 340 m. The patrol never knew where it came from.",
  performance: [
    { label: "Shots fired", value: "1" },
    { label: "Accuracy", value: "100%" },
    { label: "Distance", value: "340 m" },
    { label: "Time", value: "02:48" },
    { label: "Detection", value: "0%" },
    { label: "Wind compensation", value: "Excellent" },
  ],
  replay: {
    path: [
      { x: 0, y: 0 },
      { x: 0.25, y: 0.35 },
      { x: 0.5, y: 0.45 },
      { x: 0.75, y: 0.3 },
      { x: 1, y: 0 },
    ],
    flightTimeS: 0.46,
    windDriftMil: 0.8,
    dropMil: 2.4,
  },
  xpGained: 900,
  cashGained: 1200,
  levelBefore: 12,
  levelAfter: 13,
  skillPointsGained: 1,
  unlocks: ["12x scope"],
  skillTree: {
    steadiness: ["on", "on", "available"],
    observation: ["on", "available", "locked"],
    stealth: ["on", "on", "locked"],
    ballistics: ["available", "locked", "locked"],
  },
};
