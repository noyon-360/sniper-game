import { PARTS } from "@/game/data/parts";
import type { Mission, MissionResult, SkillBranch, SkillNodeState } from "@/game/data/types";
import { formatClock } from "@/lib/format";
import { FAIL_COPY, type MissionOutcome } from "./mission-rules";
import type { ShotRecord } from "./mission-sim";
import { levelForXp, skillPointsAvailable } from "./progression";
import type { Score } from "./scoring";

/** Plain-data summary of a finished mission, taken from the sim at reveal time. */
export interface MissionReport {
  outcome: MissionOutcome;
  detection: number;
  timeUsedS: number;
  shots: ShotRecord[];
  targetId: string;
}

const REPLAY_POINTS = 32;

/**
 * Side-view replay: x is 0–1 along the shot, y is metres above the straight
 * line from muzzle to impact (the arc the player compensated for).
 */
export function replayPath(path: readonly [number, number, number][]): { x: number; y: number }[] {
  if (path.length < 2)
    return [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];
  const a = path[0];
  const b = path[path.length - 1];
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]) || 1;
  const f = [d[0] / len, d[1] / len, d[2] / len];
  const step = Math.max(1, Math.floor(path.length / REPLAY_POINTS));
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < path.length; i += step) {
    const p = path[i];
    const v = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    const along = v[0] * f[0] + v[1] * f[1] + v[2] * f[2];
    // Vertical offset from the chord, measured straight up.
    const chordY = a[1] + f[1] * along;
    out.push({ x: along / len, y: p[1] - chordY });
  }
  out.push({ x: 1, y: 0 });
  return out;
}

/** Best shot: the one that hit the target, else the last one fired. */
export function bestShot(shots: readonly ShotRecord[], targetId: string): ShotRecord | null {
  return (
    shots.find((s) => s.hit?.kind === "target" && s.hit.id === targetId) ??
    shots[shots.length - 1] ??
    null
  );
}

export function skillTreeState(
  branches: readonly SkillBranch[],
  level: number,
  spent: number,
): Record<string, SkillNodeState[]> {
  // Spending points arrives after the MVP: each branch's first tier is open when points are available.
  const available = skillPointsAvailable(level, spent) > 0;
  return Object.fromEntries(
    branches.map((b) => [
      b.id,
      Array.from({ length: b.tiers }, (_, i): SkillNodeState =>
        i === 0 && available ? "available" : "locked",
      ),
    ]),
  );
}

export interface BuildResultInput {
  mission: Mission;
  report: MissionReport;
  score: Score;
  xpBefore: number;
  skillPointsSpent: number;
  branches: readonly SkillBranch[];
}

export function buildMissionResult(i: BuildResultInput): MissionResult {
  const { report, score, mission } = i;
  const success = report.outcome.status === "success";
  const levelBefore = levelForXp(i.xpBefore);
  const levelAfter = levelForXp(i.xpBefore + score.xp);
  const shots = report.shots;
  const hits = shots.filter((s) => s.hit?.kind === "target" && s.hit.id === report.targetId).length;
  const best = bestShot(shots, report.targetId);
  const undetected = success && report.detection < 30;

  const tags = [
    success ? "Mission complete" : "Mission failed",
    ...(undetected ? ["Undetected"] : []),
    ...(success ? [`Rating ${score.rating}`] : []),
  ];
  const summary = success
    ? `${hits === 1 && shots.length === 1 ? "One clean shot" : `Target down after ${shots.length} shots`} at ${Math.round(best?.distanceM ?? 0)} m.${undetected ? " The patrol never knew where it came from." : ""}`
    : FAIL_COPY[report.outcome.reason ?? "timeout"].body;

  return {
    missionId: mission.id,
    success,
    tags,
    summary,
    performance: [
      { label: "Shots fired", value: String(shots.length) },
      {
        label: "Accuracy",
        value: shots.length ? `${Math.round((hits / shots.length) * 100)}%` : "—",
      },
      { label: "Distance", value: best ? `${Math.round(best.distanceM)} m` : "—" },
      { label: "Time", value: formatClock(report.timeUsedS) },
      { label: "Detection", value: `${Math.round(report.detection)}%` },
      {
        label: "Wind compensation",
        value: !success ? "—" : report.outcome.firstShotHit ? "Excellent" : "Good",
      },
    ],
    replay: {
      path: best
        ? replayPath(best.path)
        : [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
          ],
      flightTimeS: best?.flightTimeS ?? 0,
      windDriftMil: Math.abs(best?.driftMil ?? 0),
      dropMil: best?.dropMil ?? 0,
    },
    xpGained: score.xp,
    cashGained: score.cash,
    levelBefore,
    levelAfter,
    skillPointsGained: Math.max(0, levelAfter - levelBefore),
    unlocks: PARTS.filter((p) => p.unlockLevel > levelBefore && p.unlockLevel <= levelAfter).map(
      (p) => p.name,
    ),
    skillTree: skillTreeState(i.branches, levelAfter, i.skillPointsSpent),
  };
}
