import type { SceneLayout, TerrainConfig } from "@/game/data/scenes";
import { createRng } from "@/lib/random";

export type HeightFn = (x: number, z: number) => number;

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * Builds the terrain height function. Pure and deterministic for a given
 * config, so rendering and (from M4) ballistics agree on where the ground is.
 */
export function createHeightFn(cfg: TerrainConfig): HeightFn {
  const rng = createRng(cfg.seed);
  const p = Array.from({ length: 6 }, () => rng.range(0, Math.PI * 2));
  const { hillAmplitude: A, ridge, clearing, valley } = cfg;

  const hills = (x: number, z: number) =>
    A * 0.6 * Math.sin(x * 0.0042 + p[0]) * Math.cos(z * 0.0031 + p[1]) +
    A * 0.3 * Math.sin((x + z) * 0.0093 + p[2]) +
    A * 0.1 * Math.sin(x * 0.021 + p[3]) * Math.sin(z * 0.017 + p[4]);

  const clearingLevel = hills(clearing.x, clearing.z);

  return (x, z) => {
    let h = hills(x, z);

    // Valley: a soft trough along the sightline between ridge and clearing.
    const along =
      smoothstep(valley.zStart, valley.zStart - 40, z) *
      smoothstep(valley.zEnd, valley.zEnd + 40, z);
    h -= valley.depth * along * Math.exp(-(x * x) / (2 * valley.width * valley.width));

    // Ridge bump the sniper lies on.
    const dr2 = (x - ridge.x) ** 2 + (z - ridge.z) ** 2;
    h += ridge.height * Math.exp(-dr2 / (2 * ridge.radius * ridge.radius));

    // Flatten the clearing to a single level, blending out at the edge.
    const dc = Math.hypot(x - clearing.x, z - clearing.z);
    const flat = 1 - smoothstep(clearing.radius, clearing.radius + clearing.blend, dc);
    return h + (clearingLevel - h) * flat;
  };
}

export interface TreeInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotation: number;
}

/** Seeded tree scatter that keeps the clearing and road open. */
export function scatterTrees(
  layout: SceneLayout,
  heightAt: HeightFn,
  count = layout.trees.count,
): TreeInstance[] {
  const rng = createRng(layout.terrain.seed + 101);
  const { bounds, clearingMargin, roadMargin, accents } = layout.trees;
  const { clearing } = layout.terrain;
  const out: TreeInstance[] = [];

  let guard = 0;
  while (out.length < count && guard++ < count * 20) {
    const x = rng.range(bounds.minX, bounds.maxX);
    const z = rng.range(bounds.minZ, bounds.maxZ);
    if (Math.hypot(x - clearing.x, z - clearing.z) < clearingMargin) continue;
    if (Math.abs(z - layout.road.z) < layout.road.width / 2 + roadMargin) continue;
    // Keep the sightline corridor in front of the ridge mostly open.
    if (Math.abs(x) < 40 && z > clearing.z + clearingMargin) continue;
    out.push({
      x,
      y: heightAt(x, z),
      z,
      scale: rng.range(0.75, 1.35),
      rotation: rng.range(0, Math.PI * 2),
    });
  }
  for (const a of accents) {
    out.push({
      x: a.x,
      y: heightAt(a.x, a.z),
      z: a.z,
      scale: a.scale,
      rotation: rng.range(0, Math.PI * 2),
    });
  }
  return out;
}

/** Sniper eye position on the ridge. */
export function sniperEye(layout: SceneLayout, heightAt: HeightFn): [number, number, number] {
  const { x, z } = layout.terrain.ridge;
  return [x, heightAt(x, z) + layout.eyeHeight, z];
}

/** True if the straight line a→b stays at least `clearance` m above the terrain. */
export function hasLineOfSight(
  heightAt: HeightFn,
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  clearance = 0.5,
  samples = 200,
): boolean {
  for (let i = 1; i < samples; i++) {
    const t = i / samples;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const z = a[2] + (b[2] - a[2]) * t;
    if (y < heightAt(x, z) + clearance) return false;
  }
  return true;
}
