import type { Part, RifleStats } from "@/game/data/types";
import { normalize, type Vec3 } from "@/game/physics/ballistics";
import {
  BASE_DRAG,
  BOLT_CYCLE_S,
  DISPERSION_RAD_MAX,
  MUZZLE_VELOCITY_MPS,
  WIND_GAIN,
} from "@/lib/constants";
import { gaussian, type Rng } from "@/lib/random";

/** Ballistic parameters derived from the loadout. */
export interface BallisticProfile {
  muzzleVelocity: number;
  dragK: number;
  windGain: number;
  /** 1σ angular dispersion, radians. */
  dispersionRad: number;
  suppressed: boolean;
}

export function ballisticProfile(stats: RifleStats, parts: readonly Part[]): BallisticProfile {
  let mvMul = 1;
  let dragMul = 1;
  let windMul = 1;
  let suppressed = false;
  for (const p of parts) {
    mvMul *= p.mods.muzzleVelocityMul ?? 1;
    dragMul *= p.mods.dragMul ?? 1;
    windMul *= p.mods.windSensitivityMul ?? 1;
    suppressed ||= p.mods.suppressed === true;
  }
  return {
    // Range stat nudges velocity slightly: ±5% across the 0–100 scale.
    muzzleVelocity: MUZZLE_VELOCITY_MPS * mvMul * (0.95 + stats.range / 1000),
    dragK: BASE_DRAG * dragMul,
    windGain: WIND_GAIN * windMul,
    dispersionRad: DISPERSION_RAD_MAX * (1 - stats.accuracy / 100),
    suppressed,
  };
}

export function canFire(now: number, lastFireT: number, ammo: number): boolean {
  // Tiny epsilon so float accumulation never makes a full cycle read as short.
  return ammo > 0 && now - lastFireT >= BOLT_CYCLE_S - 1e-9;
}

/** Jitters a unit direction by a seeded Gaussian angular error. */
export function applyDispersion(dir: Readonly<Vec3>, sigmaRad: number, rng: Rng): Vec3 {
  if (sigmaRad <= 0) return [dir[0], dir[1], dir[2]];
  const right = normalize([-dir[2], 0, dir[0]]);
  const up: Vec3 = [
    right[1] * dir[2] - right[2] * dir[1],
    right[2] * dir[0] - right[0] * dir[2],
    right[0] * dir[1] - right[1] * dir[0],
  ];
  const dx = gaussian(rng) * sigmaRad;
  const dy = gaussian(rng) * sigmaRad;
  return normalize([
    dir[0] + right[0] * dx + up[0] * dy,
    dir[1] + right[1] * dx + up[1] * dy,
    dir[2] + right[2] * dx + up[2] * dy,
  ]);
}
