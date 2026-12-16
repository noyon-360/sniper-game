"use client";

import { currentZoom, useMissionStore } from "@/game/store/mission-store";
import { fovForZoom } from "@/game/systems/scope";

/* Figma "Scope View" (8:198): an 800×800 circle on a 900-tall frame. Geometry
   below is in that 800-unit space and scales with the circle. */
const C = 400;
const POST = 3;
const GAP = 70; // half-length of the fine centre cross
const MIL_SPACING = 45;
const MIL_OFFSETS = [1, 2, 3, 4, 5, 6].flatMap((k) => [-k * MIL_SPACING, k * MIL_SPACING]);

/**
 * Circular scope mask with dark surround, edge vignette and reticle
 * (heavy posts, fine centre cross, mil dots). The red ring is the predicted
 * impact point from the Rangefinder / Wind meter: put it on the target.
 */
export function ScopeOverlay() {
  const impact = useMissionStore((s) => s.hud.impactMil);
  const fovDeg = useMissionStore((s) => fovForZoom(currentZoom(s)));
  // The circle is 800 units for 800/900 of the viewport height, which spans the vertical FOV.
  const unitsPerMil = 900 / (((fovDeg * Math.PI) / 180) * 1000);
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <div className="relative aspect-square h-[min(88.9vh,88.9vw)] rounded-full shadow-[0_0_0_100vmax_var(--color-canvas),inset_0_0_90px_24px_color-mix(in_srgb,var(--color-canvas)_70%,transparent)]">
        <svg viewBox="0 0 800 800" className="absolute inset-0 size-full" aria-hidden>
          <g className="fill-canvas" fillOpacity={0.9}>
            <rect x={0} y={C - 1} width={C - GAP} height={POST} />
            <rect x={C + GAP} y={C - 1} width={C - GAP} height={POST} />
            <rect x={C - 1} y={0} width={POST} height={C - GAP} />
            <rect x={C - 1} y={C + GAP} width={POST} height={C - GAP} />
            <rect x={C - GAP} y={C} width={GAP * 2} height={1} />
            <rect x={C} y={C - GAP} width={1} height={GAP * 2} />
            {MIL_OFFSETS.map((o) => (
              <g key={o}>
                <circle cx={C + o} cy={C} r={3} />
                <circle cx={C} cy={C + o} r={3} />
              </g>
            ))}
          </g>
          {impact && (
            <circle
              cx={C + impact.x * unitsPerMil}
              cy={C + impact.y * unitsPerMil}
              r={6}
              className="fill-none stroke-danger"
              strokeWidth={2}
            />
          )}
        </svg>
      </div>
    </div>
  );
}
