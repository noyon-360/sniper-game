import {
  BREATH_HOLD_BASE_S,
  BREATH_PENALTY_S,
  BREATH_RECHARGE_S,
  HEARTBEAT_AMP_RAD,
  HOLD_SWAY_MUL,
  PENALTY_SWAY_MUL,
  SWAY_AMP_RAD,
} from "@/lib/constants";

/** Human factors: sway, heartbeat and hold breath (MVP_PROMPT §6.6). */

export interface AimProfile {
  /** 0 (shaky) … 0.9 (rock steady). */
  stability: number;
  /** Seconds of breath hold from a full bar. */
  maxHoldS: number;
}

export interface AimProfileInput {
  /** Rifle Stability stat, 0–100. */
  rifleStability: number;
  /** Rifle Weight stat, 0–100. */
  rifleWeight: number;
  /** Operator Steadiness, 0–100. */
  steadiness: number;
  /** Operator Stamina, 0–100. */
  stamina: number;
  /** Area cold effect, 0–1. */
  coldEffect: number;
  /** Operator passive, e.g. 0.15 for +15% steadiness in the cold. */
  coldSteadinessBonus?: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function aimProfile(i: AimProfileInput): AimProfile {
  const coldBonus = i.coldEffect >= 0.5 ? (i.coldSteadinessBonus ?? 0) : 0;
  const steady = Math.min(1, (i.steadiness / 100) * (1 + coldBonus));
  const stability = clamp(
    0.5 * (i.rifleStability / 100) + 0.5 * steady - 0.2 * i.coldEffect,
    0,
    0.9,
  );
  const maxHoldS =
    BREATH_HOLD_BASE_S * (0.8 + 0.4 * (i.stamina / 100)) * (1.1 - 0.2 * (i.rifleWeight / 100));
  return { stability, maxHoldS };
}

/** Smooth Lissajous-style pattern, each axis within [−1, 1]. */
export function swayPattern(t: number): { x: number; y: number } {
  return {
    x: 0.6 * Math.sin(0.9 * t) + 0.4 * Math.sin(2.3 * t + 1.3),
    y: 0.6 * Math.sin(1.3 * t + 0.5) + 0.4 * Math.sin(1.7 * t + 2.1),
  };
}

/* ---------- breath ---------- */

export interface BreathState {
  /** 0 (empty) … 1 (full). */
  charge: number;
  holding: boolean;
  /** Seconds left of the post-hold shaky period. */
  penaltyS: number;
}

export const FULL_BREATH: BreathState = { charge: 1, holding: false, penaltyS: 0 };
/** Minimum charge needed to start a new hold. */
const MIN_START_CHARGE = 0.15;

export function stepBreath(
  s: BreathState,
  wantHold: boolean,
  dt: number,
  maxHoldS: number,
): BreathState {
  if (s.penaltyS > 0) {
    return {
      charge: Math.min(1, s.charge + dt / BREATH_RECHARGE_S),
      holding: false,
      penaltyS: Math.max(0, s.penaltyS - dt),
    };
  }
  if (wantHold && (s.holding || s.charge >= MIN_START_CHARGE)) {
    const charge = s.charge - dt / maxHoldS;
    if (charge <= 0) return { charge: 0, holding: false, penaltyS: BREATH_PENALTY_S };
    return { charge, holding: true, penaltyS: 0 };
  }
  return { charge: Math.min(1, s.charge + dt / BREATH_RECHARGE_S), holding: false, penaltyS: 0 };
}

export function breathSwayMultiplier(s: BreathState): number {
  if (s.holding) return HOLD_SWAY_MUL;
  return s.penaltyS > 0 ? PENALTY_SWAY_MUL : 1;
}

/* ---------- heart ---------- */

/** 60–100 BPM; rises as breath runs low, after a failed hold, and with stress (0–1). */
export function heartRate(s: BreathState, stress = 0): number {
  const bpm = 66 + 14 * (1 - s.charge) + (s.penaltyS > 0 ? 8 : 0) + 20 * stress;
  return clamp(bpm, 60, 100);
}

/** Short upward kick at the start of each beat, 0…1. */
export function heartbeatKick(t: number, bpm: number): number {
  const phase = ((t * bpm) / 60) % 1;
  return phase < 0.12 ? Math.sin((phase / 0.12) * Math.PI) : 0;
}

/** Reticle offset in radians (yaw right-positive is applied by the camera rig). */
export function aimOffset(
  t: number,
  profile: AimProfile,
  swayMul: number,
  bpm: number,
): { yaw: number; pitch: number } {
  const amp = SWAY_AMP_RAD * (1 - profile.stability) * swayMul;
  const p = swayPattern(t);
  const beat = HEARTBEAT_AMP_RAD * (1 - 0.5 * profile.stability) * heartbeatKick(t, bpm);
  return { yaw: amp * p.x, pitch: amp * p.y + beat };
}
