import { describeTarget, targetTraits, type TargetDescription } from "./target";

/** Spotter hints (MVP_PROMPT §6.8): region at 0:20, direction at 0:50, key trait at 1:30. */
export const SPOTTER_HINT_TIMES_S = [20, 50, 90] as const;

export interface SpotterContext {
  target: { x: number; z: number; heading: number; moving: boolean };
  clearing: { x: number; z: number };
  description: TargetDescription;
}

/** Shooter faces −Z: smaller z is farther away, larger x is to the right. */
export function regionHint(
  target: { x: number; z: number },
  clearing: { x: number; z: number },
): string {
  const dx = target.x - clearing.x;
  const dz = target.z - clearing.z;
  if (Math.hypot(dx, dz) < 15)
    return "Target is near the middle of the clearing, close to the well.";
  const depth = Math.abs(dz) < 12 ? "" : dz < 0 ? "far" : "near";
  const side = Math.abs(dx) < 12 ? "" : dx > 0 ? "right" : "left";
  const where = [depth, side].filter(Boolean).join("-");
  return `Target is on the ${where} side of the clearing.`;
}

export function directionHint(target: SpotterContext["target"]): string {
  if (!target.moving) return "Target has stopped. Last seen standing still.";
  // Heading 0 faces −Z (away from us); positive turns left.
  const fx = -Math.sin(target.heading);
  const fz = -Math.cos(target.heading);
  const dir =
    Math.abs(fx) > Math.abs(fz)
      ? fx > 0
        ? "right"
        : "left"
      : fz < 0
        ? "away from us"
        : "toward us";
  return `Last seen moving ${dir}.`;
}

export function traitHint(d: TargetDescription): string {
  const [, accessory] = targetTraits(d);
  return `Look for the ${accessory.label.toLowerCase()}. Full description: ${describeTarget(d)}.`;
}

export function spotterHint(index: number, ctx: SpotterContext): string {
  if (index === 0) return regionHint(ctx.target, ctx.clearing);
  if (index === 1) return directionHint(ctx.target);
  return traitHint(ctx.description);
}
