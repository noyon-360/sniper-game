import { BALLISTICS_DT_S, GRAVITY_MPS2, MAX_SHOT_RANGE_M, MAX_SHOT_TIME_S } from "@/lib/constants";

/**
 * Game-tuned projectile model (MVP_PROMPT §6.4): gravity, quadratic drag on
 * the air-relative velocity, fixed timestep, semi-implicit Euler. Pure and
 * deterministic — no React, no Three.
 */
export type Vec3 = [number, number, number];

/** A standing person: feet at (x, y, z), head sphere on top of a body capsule. */
export interface CapsuleTarget {
  id: string;
  x: number;
  y: number;
  z: number;
  height: number;
  radius: number;
  headRadius: number;
}

export type HitZone = "head" | "torso" | "legs";

export type ShotHit = { kind: "target"; id: string; zone: HitZone } | { kind: "terrain" };

export interface ShotParams {
  origin: Readonly<Vec3>;
  /** Unit vector. */
  direction: Readonly<Vec3>;
  muzzleVelocity: number;
  dragK: number;
  /** Air velocity felt by the bullet (already scaled by any gameplay gain), m/s. */
  wind: Readonly<Vec3>;
  heightAt?: (x: number, z: number) => number;
  targets?: readonly CapsuleTarget[];
  maxRange?: number;
  maxTime?: number;
  dt?: number;
  /** Record a path point every N steps. */
  recordEvery?: number;
}

export interface ShotResult {
  /** Sampled positions, `pathDt` seconds apart, ending at `end`. */
  path: Vec3[];
  pathDt: number;
  end: Vec3;
  flightTime: number;
  /** Straight-line distance from origin to end. */
  distance: number;
  hit: ShotHit | null;
  endReason: "target" | "terrain" | "range" | "time";
}

export function simulateShot(params: ShotParams): ShotResult {
  const {
    origin,
    direction,
    muzzleVelocity,
    dragK,
    wind,
    heightAt,
    targets = [],
    maxRange = MAX_SHOT_RANGE_M,
    maxTime = MAX_SHOT_TIME_S,
    dt = BALLISTICS_DT_S,
    recordEvery = 4,
  } = params;

  const p: Vec3 = [origin[0], origin[1], origin[2]];
  const v: Vec3 = [
    direction[0] * muzzleVelocity,
    direction[1] * muzzleVelocity,
    direction[2] * muzzleVelocity,
  ];
  const path: Vec3[] = [[p[0], p[1], p[2]]];
  let t = 0;
  let step = 0;

  const finish = (end: Vec3, hit: ShotHit | null, reason: ShotResult["endReason"]): ShotResult => {
    path.push(end);
    return {
      path,
      pathDt: dt * recordEvery,
      end,
      flightTime: t,
      distance: dist(origin, end),
      hit,
      endReason: reason,
    };
  };

  while (true) {
    // Semi-implicit Euler: update velocity first, then position with the new velocity.
    const rx = v[0] - wind[0];
    const ry = v[1] - wind[1];
    const rz = v[2] - wind[2];
    const rel = Math.hypot(rx, ry, rz);
    v[0] += -dragK * rel * rx * dt;
    v[1] += (-GRAVITY_MPS2 - dragK * rel * ry) * dt;
    v[2] += -dragK * rel * rz * dt;

    const p0: Vec3 = [p[0], p[1], p[2]];
    p[0] += v[0] * dt;
    p[1] += v[1] * dt;
    p[2] += v[2] * dt;
    t += dt;
    step++;

    const th = firstTargetHit(p0, p, targets);
    if (th) return finish(th.point, { kind: "target", id: th.id, zone: th.zone }, "target");

    if (heightAt && p[1] < heightAt(p[0], p[2])) {
      return finish(terrainIntersection(p0, p, heightAt), { kind: "terrain" }, "terrain");
    }
    if (dist(origin, p) > maxRange) return finish([p[0], p[1], p[2]], null, "range");
    if (t >= maxTime) return finish([p[0], p[1], p[2]], null, "time");

    if (step % recordEvery === 0) path.push([p[0], p[1], p[2]]);
  }
}

/**
 * Drop and drift of an impact relative to the aim line, in metres and
 * milliradians. Drop is positive below the line; drift is positive to the
 * shooter's right.
 */
export interface ShotMetrics {
  along: number;
  dropM: number;
  driftM: number;
  dropMil: number;
  driftMil: number;
}

export function shotMetrics(
  origin: Readonly<Vec3>,
  aimDir: Readonly<Vec3>,
  impact: Readonly<Vec3>,
): ShotMetrics {
  const d = sub(impact, origin);
  const along = dot(d, aimDir);
  const right = normalize(cross(aimDir, [0, 1, 0]));
  const up = cross(right, aimDir);
  const dropM = -dot(d, up);
  const driftM = dot(d, right);
  const k = along > 0 ? 1000 / along : 0;
  return { along, dropM, driftM, dropMil: dropM * k, driftMil: driftM * k };
}

/* ---------- hit tests ---------- */

interface TargetHit {
  id: string;
  zone: HitZone;
  point: Vec3;
  s: number;
}

function firstTargetHit(
  a: Readonly<Vec3>,
  b: Readonly<Vec3>,
  targets: readonly CapsuleTarget[],
): TargetHit | null {
  let best: TargetHit | null = null;
  for (const tg of targets) {
    // Cheap reject: segment is far from the target's column.
    const pad = tg.radius + 4;
    if (
      Math.max(a[0], b[0]) < tg.x - pad ||
      Math.min(a[0], b[0]) > tg.x + pad ||
      Math.max(a[2], b[2]) < tg.z - pad ||
      Math.min(a[2], b[2]) > tg.z + pad
    ) {
      continue;
    }
    const hit = hitTarget(a, b, tg);
    if (hit && (!best || hit.s < best.s)) best = hit;
  }
  return best;
}

/** Head sphere first (it sits above the body), then the body capsule split into torso/legs. */
export function hitTarget(
  a: Readonly<Vec3>,
  b: Readonly<Vec3>,
  tg: CapsuleTarget,
): TargetHit | null {
  const headC: Vec3 = [tg.x, tg.y + tg.height - tg.headRadius, tg.z];
  const hs = closestOnSegment(a, b, headC);
  if (dist(lerp(a, b, hs), headC) <= tg.headRadius) {
    return { id: tg.id, zone: "head", point: lerp(a, b, hs), s: hs };
  }
  const bodyTop = tg.y + tg.height - 2 * tg.headRadius;
  const bodyBottom = tg.y + tg.radius;
  if (bodyTop <= bodyBottom) return null;
  const { s, t, distance } = segmentSegment(a, b, [tg.x, bodyBottom, tg.z], [tg.x, bodyTop, tg.z]);
  if (distance > tg.radius) return null;
  const axisY = bodyBottom + (bodyTop - bodyBottom) * t;
  const zone: HitZone = axisY < tg.y + tg.height * 0.45 ? "legs" : "torso";
  return { id: tg.id, zone, point: lerp(a, b, s), s };
}

function terrainIntersection(
  above: Readonly<Vec3>,
  below: Readonly<Vec3>,
  heightAt: (x: number, z: number) => number,
): Vec3 {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    const q = lerp(above, below, mid);
    if (q[1] < heightAt(q[0], q[2])) hi = mid;
    else lo = mid;
  }
  return lerp(above, below, hi);
}

/* ---------- vector helpers ---------- */

const sub = (a: Readonly<Vec3>, b: Readonly<Vec3>): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Readonly<Vec3>, b: Readonly<Vec3>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Readonly<Vec3>, b: Readonly<Vec3>): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dist = (a: Readonly<Vec3>, b: Readonly<Vec3>) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lerp = (a: Readonly<Vec3>, b: Readonly<Vec3>, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export function normalize(a: Readonly<Vec3>): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

function closestOnSegment(a: Readonly<Vec3>, b: Readonly<Vec3>, p: Readonly<Vec3>): number {
  const ab = sub(b, a);
  const len2 = dot(ab, ab);
  if (len2 === 0) return 0;
  return Math.min(1, Math.max(0, dot(sub(p, a), ab) / len2));
}

/** Closest points between segments p1q1 and p2q2 (Ericson, Real-Time Collision Detection 5.1.9). */
function segmentSegment(
  p1: Readonly<Vec3>,
  q1: Readonly<Vec3>,
  p2: Readonly<Vec3>,
  q2: Readonly<Vec3>,
): { s: number; t: number; distance: number } {
  const d1 = sub(q1, p1);
  const d2 = sub(q2, p2);
  const r = sub(p1, p2);
  const a = dot(d1, d1);
  const e = dot(d2, d2);
  const f = dot(d2, r);
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
  let s: number;
  let t: number;
  if (a <= 1e-12 && e <= 1e-12) {
    s = t = 0;
  } else if (a <= 1e-12) {
    s = 0;
    t = clamp01(f / e);
  } else {
    const c = dot(d1, r);
    if (e <= 1e-12) {
      t = 0;
      s = clamp01(-c / a);
    } else {
      const b = dot(d1, d2);
      const denom = a * e - b * b;
      s = denom !== 0 ? clamp01((b * f - c * e) / denom) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp01(-c / a);
      } else if (t > 1) {
        t = 1;
        s = clamp01((b - c) / a);
      }
    }
  }
  const c1 = lerp(p1, q1, s);
  const c2 = lerp(p2, q2, t);
  return { s, t, distance: dist(c1, c2) };
}
