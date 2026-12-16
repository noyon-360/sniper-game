import type { ShotHit } from "@/game/physics/ballistics";

/** Mission outcome rules (MVP_PROMPT §6.8–6.10). Pure state transitions. */

export type FailReason =
  "wrong-target" | "target-escaped" | "out-of-ammo" | "compromised" | "timeout";

export interface MissionOutcome {
  status: "active" | "success" | "failed";
  reason: FailReason | null;
  /** Sim time when the result becomes visible (after the bullet lands). */
  revealAt: number | null;
  shotsFired: number;
  firstShotHit: boolean | null;
  markedCorrect: boolean;
  wrongMarks: number;
  /** Leg hit: the target flees; it must be hit again before this time. */
  woundedUntil: number | null;
}

export const WOUNDED_WINDOW_S = 5;

export const INITIAL_OUTCOME: MissionOutcome = {
  status: "active",
  reason: null,
  revealAt: null,
  shotsFired: 0,
  firstShotHit: null,
  markedCorrect: false,
  wrongMarks: 0,
  woundedUntil: null,
};

export type ShotEffect = "target-down" | "target-wounded" | "bystander-down" | "miss";

/**
 * Resolves a shot. `arriveAt` is when the bullet lands (fire time + flight
 * time); results are revealed then.
 */
export function resolveShot(
  o: MissionOutcome,
  hit: ShotHit | null,
  targetId: string,
  arriveAt: number,
  ammoLeft: number,
): { outcome: MissionOutcome; effect: ShotEffect } {
  if (o.status !== "active") return { outcome: o, effect: "miss" };
  const shotsFired = o.shotsFired + 1;
  const onTarget = hit?.kind === "target" && hit.id === targetId;
  const firstShotHit = o.firstShotHit ?? onTarget;
  const base = { ...o, shotsFired, firstShotHit };

  if (hit?.kind === "target" && !onTarget) {
    return {
      outcome: { ...base, status: "failed", reason: "wrong-target", revealAt: arriveAt },
      effect: "bystander-down",
    };
  }
  if (onTarget) {
    const legs = hit.zone === "legs";
    // A leg hit wounds; any second hit on a wounded target finishes the job.
    if (legs && o.woundedUntil === null) {
      if (ammoLeft === 0) {
        return {
          outcome: {
            ...base,
            status: "failed",
            reason: "out-of-ammo",
            revealAt: arriveAt,
            woundedUntil: arriveAt + WOUNDED_WINDOW_S,
          },
          effect: "target-wounded",
        };
      }
      return {
        outcome: { ...base, woundedUntil: arriveAt + WOUNDED_WINDOW_S },
        effect: "target-wounded",
      };
    }
    return {
      outcome: { ...base, status: "success", reason: null, revealAt: arriveAt, woundedUntil: null },
      effect: "target-down",
    };
  }
  if (ammoLeft === 0) {
    return {
      outcome: { ...base, status: "failed", reason: "out-of-ammo", revealAt: arriveAt },
      effect: "miss",
    };
  }
  return { outcome: base, effect: "miss" };
}

/** Time-based rules: a wounded target that isn't finished in time escapes. */
export function tickOutcome(o: MissionOutcome, t: number): MissionOutcome {
  if (o.status === "active" && o.woundedUntil !== null && t > o.woundedUntil) {
    return { ...o, status: "failed", reason: "target-escaped", revealAt: t };
  }
  return o;
}

export function failMission(o: MissionOutcome, reason: FailReason, t: number): MissionOutcome {
  if (o.status !== "active") return o;
  return { ...o, status: "failed", reason, revealAt: t };
}

export type MarkResult = "correct" | "wrong" | "none";

export function resolveMark(
  o: MissionOutcome,
  markedId: string | null,
  targetId: string,
): { outcome: MissionOutcome; result: MarkResult } {
  if (o.status !== "active" || markedId === null) return { outcome: o, result: "none" };
  if (markedId === targetId) return { outcome: { ...o, markedCorrect: true }, result: "correct" };
  return { outcome: { ...o, wrongMarks: o.wrongMarks + 1 }, result: "wrong" };
}

export const FAIL_COPY: Record<FailReason, { title: string; body: string }> = {
  "wrong-target": { title: "Wrong target", body: "You hit a bystander. The mission is over." },
  "target-escaped": { title: "Target escaped", body: "The wounded target got away." },
  "out-of-ammo": { title: "Out of ammo", body: "No rounds left and the target is still moving." },
  compromised: { title: "Compromised", body: "You were spotted. Extract now." },
  timeout: { title: "Target lost", body: "The crowd dispersed before you took the shot." },
};
