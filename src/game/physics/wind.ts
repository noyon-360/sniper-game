import { createRng } from "@/lib/random";

/**
 * Seeded gusting wind (MVP_PROMPT §6.5). World frame: the shooter faces −Z,
 * so +X is "to the right". Direction is the way the wind blows, in the XZ
 * plane: x = speed·cos(dir), z = speed·sin(dir).
 */
export interface WindModel {
  baseSpeed: number;
  baseDirRad: number;
  phases: readonly [number, number, number, number];
}

export interface WindSample {
  x: number;
  z: number;
  speed: number;
  dirRad: number;
  gusting: boolean;
}

const DEG = Math.PI / 180;
/** Gust terms add at most ±40% (0.25 + 0.15). */
export const GUST_RANGE = 0.4;
/** Slow direction wobble amplitude. */
export const DIR_WOBBLE_RAD = 15 * DEG;
const GUSTING_ABOVE = 1.15;

export function createWind(seed: number, baseSpeed: number): WindModel {
  const rng = createRng((seed ^ 0x5eed) >>> 0);
  // Mostly a crosswind, from the left or the right, so drift is readable.
  const fromLeft = rng.next() < 0.5;
  const baseDirRad = (fromLeft ? 0 : Math.PI) + rng.range(-20, 20) * DEG;
  const tau = Math.PI * 2;
  return {
    baseSpeed,
    baseDirRad,
    phases: [rng.range(0, tau), rng.range(0, tau), rng.range(0, tau), rng.range(0, tau)],
  };
}

export function windSpeedAt(m: WindModel, t: number): number {
  const [p1, p2] = m.phases;
  return m.baseSpeed * (1 + 0.25 * Math.sin(0.35 * t + p1) + 0.15 * Math.sin(0.9 * t + p2));
}

export function windDirAt(m: WindModel, t: number): number {
  const [, , p3, p4] = m.phases;
  return (
    m.baseDirRad + DIR_WOBBLE_RAD * (0.7 * Math.sin(0.12 * t + p3) + 0.3 * Math.sin(0.31 * t + p4))
  );
}

export function sampleWind(m: WindModel, t: number): WindSample {
  const speed = windSpeedAt(m, t);
  const dirRad = windDirAt(m, t);
  return {
    x: speed * Math.cos(dirRad),
    z: speed * Math.sin(dirRad),
    speed,
    dirRad,
    gusting: speed > m.baseSpeed * GUSTING_ABOVE,
  };
}

/**
 * Bearing the wind comes FROM, clockwise from straight ahead (−Z), 0–360°.
 * A wind blowing left→right (+X) comes from 270°.
 */
export function windFromDeg(w: Pick<WindSample, "x" | "z">): number {
  const deg = Math.atan2(-w.x, w.z) / DEG;
  return (deg + 360) % 360;
}

export function windFromLabel(fromDeg: number): "left" | "right" | "ahead" | "behind" {
  if (fromDeg >= 225 && fromDeg < 315) return "left";
  if (fromDeg >= 45 && fromDeg < 135) return "right";
  return fromDeg >= 135 && fromDeg < 225 ? "behind" : "ahead";
}

/** HUD readout: precise with the Wind meter tool, else rounded to ±1 m/s. */
export function windEstimate(speed: number, precise: boolean): number {
  return precise ? Math.round(speed * 10) / 10 : Math.round(speed);
}
