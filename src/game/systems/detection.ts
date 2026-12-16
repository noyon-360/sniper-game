import {
  DETECTION_DECAY_DELAY_S,
  DETECTION_DECAY_PER_S,
  DETECTION_GLINT_MIN_ZOOM,
  DETECTION_GLINT_PER_S,
  DETECTION_SHOT,
  DETECTION_SHOT_SUPPRESSED,
} from "@/lib/constants";

/** Detection meter, 0–100 % (MVP_PROMPT §6.9). Pure functions. */

export interface DetectionProfile {
  suppressed: boolean;
  /** Rifle Noise stat, 0–100. */
  noise: number;
  /** Scope glint, 0–1. */
  scopeGlint: number;
  /** Sun is out (noon); dawn fog hides glint. */
  sunGlint: boolean;
  /** Tool multipliers, e.g. ghillie suit 0.7. */
  multiplier: number;
}

export interface DetectionState {
  level: number;
  /** Sim time of the last gain (shot, wrong mark). */
  lastGainT: number;
}

export const INITIAL_DETECTION: DetectionState = { level: 0, lastGainT: -Infinity };

const clamp = (v: number) => Math.min(100, Math.max(0, v));

/** Gain from one shot: base by muzzle device, scaled by the Noise stat (50 = ×1). */
export function shotDetection(p: DetectionProfile): number {
  const base = p.suppressed ? DETECTION_SHOT_SUPPRESSED : DETECTION_SHOT;
  return base * Math.min(1.5, Math.max(0.5, p.noise / 50)) * p.multiplier;
}

/** %/s from scope glint at the current zoom. */
export function glintRate(p: DetectionProfile, zoom: number): number {
  if (!p.sunGlint || zoom < DETECTION_GLINT_MIN_ZOOM) return 0;
  return DETECTION_GLINT_PER_S * (p.scopeGlint / 0.4) * p.multiplier;
}

export function addDetection(s: DetectionState, amount: number, t: number): DetectionState {
  return { level: clamp(s.level + amount), lastGainT: t };
}

export function stepDetection(
  s: DetectionState,
  dt: number,
  t: number,
  p: DetectionProfile,
  zoom: number,
): DetectionState {
  const glint = glintRate(p, zoom);
  if (glint > 0) return { ...s, level: clamp(s.level + glint * dt) };
  if (t - s.lastGainT >= DETECTION_DECAY_DELAY_S) {
    return { ...s, level: clamp(s.level - DETECTION_DECAY_PER_S * dt) };
  }
  return s;
}

export const isCompromised = (s: DetectionState) => s.level >= 100;

export function detectionLabel(level: number): "Low" | "Medium" | "High" | "Critical" {
  if (level < 30) return "Low";
  if (level < 60) return "Medium";
  if (level < 85) return "High";
  return "Critical";
}
