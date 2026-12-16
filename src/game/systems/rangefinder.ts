import {
  hitTarget,
  shotMetrics,
  simulateShot,
  type CapsuleTarget,
  type Vec3,
} from "@/game/physics/ballistics";
import type { BallisticProfile } from "./shooting";

/** Rangefinder and hold tables for the Range card (MVP_PROMPT §7). Pure TS. */

/** Distance to the first terrain point or person along a ray; null if none within `max`. */
export function rangeAlongRay(
  heightAt: (x: number, z: number) => number,
  targets: readonly CapsuleTarget[],
  eye: Readonly<Vec3>,
  dir: Readonly<Vec3>,
  max = 1500,
  step = 2,
): number | null {
  let prev: Vec3 = [eye[0], eye[1], eye[2]];
  for (let d = step; d <= max; d += step) {
    const p: Vec3 = [eye[0] + dir[0] * d, eye[1] + dir[1] * d, eye[2] + dir[2] * d];
    let best: number | null = null;
    for (const t of targets) {
      const hit = hitTarget(prev, p, t);
      if (hit && (best === null || hit.s < best)) best = hit.s;
    }
    if (best !== null) return d - step + best * step;
    if (p[1] < heightAt(p[0], p[2])) {
      // Refine the crossing inside this step.
      let lo = d - step;
      let hi = d;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        const q = [eye[0] + dir[0] * mid, eye[1] + dir[1] * mid, eye[2] + dir[2] * mid];
        if (q[1] < heightAt(q[0], q[2])) hi = mid;
        else lo = mid;
      }
      return hi;
    }
    prev = p;
  }
  return null;
}

/** Drop and per-m/s crosswind drift (mils) by range, from two reference shots. */
export interface HoldTable {
  ranges: number[];
  dropMil: number[];
  driftMilPerMps: number[];
}

export function buildHoldTable(b: BallisticProfile, maxRange = 900): HoldTable {
  const origin: Vec3 = [0, 0, 0];
  const dir: Vec3 = [0, 0, -1];
  const base = {
    origin,
    direction: dir,
    muzzleVelocity: b.muzzleVelocity,
    dragK: b.dragK,
    maxRange,
    recordEvery: 4,
  };
  const calm = simulateShot({ ...base, wind: [0, 0, 0] });
  const windy = simulateShot({ ...base, wind: [b.windGain, 0, 0] });
  const ranges: number[] = [];
  const dropMil: number[] = [];
  const driftMilPerMps: number[] = [];
  const n = Math.min(calm.path.length, windy.path.length);
  for (let i = 1; i < n; i++) {
    const m = shotMetrics(origin, dir, calm.path[i]);
    const w = shotMetrics(origin, dir, windy.path[i]);
    ranges.push(m.along);
    dropMil.push(m.dropMil);
    driftMilPerMps.push(w.driftMil);
  }
  return { ranges, dropMil, driftMilPerMps };
}

function interp(xs: number[], ys: number[], x: number): number {
  if (xs.length === 0) return 0;
  if (x <= xs[0]) return ys[0] * (x / xs[0]);
  for (let i = 1; i < xs.length; i++) {
    if (x <= xs[i]) {
      const k = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return ys[i - 1] + (ys[i] - ys[i - 1]) * k;
    }
  }
  return ys[ys.length - 1];
}

/**
 * Predicted impact offset from the reticle at `range` in mils:
 * x positive = right, y positive = below.
 */
export function predictedImpactMil(
  table: HoldTable,
  range: number,
  crosswindMps: number,
): { x: number; y: number } {
  return {
    x: interp(table.ranges, table.driftMilPerMps, range) * crosswindMps,
    y: interp(table.ranges, table.dropMil, range),
  };
}

/** Wind component across the line of fire (positive blows left → right). */
export function crosswind(wind: { x: number; z: number }, dir: Readonly<Vec3>): number {
  const len = Math.hypot(dir[0], dir[2]) || 1;
  // Right-hand vector of a horizontal aim direction.
  return (wind.x * -dir[2] + wind.z * dir[0]) / len;
}
