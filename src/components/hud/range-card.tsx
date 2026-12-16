"use client";

import { useMissionStore } from "@/game/store/mission-store";
import { HudCard } from "./hud-card";

const DASH = "—";

/**
 * Figma Range Card (8:264). Distance and elevation need the Rangefinder;
 * wind drift needs the Wind meter. Values are the predicted impact offset
 * from the reticle (also drawn as the red ring in the scope).
 */
export function RangeCard({
  rangefinder,
  windMeter,
  className,
}: {
  rangefinder: boolean;
  windMeter: boolean;
  className?: string;
}) {
  const range = useMissionStore((s) => (s.hud.rangeM === null ? null : Math.round(s.hud.rangeM)));
  const elev = useMissionStore((s) => s.hud.impactMil?.y ?? null);
  const drift = useMissionStore((s) => s.hud.impactMil?.x ?? null);
  const elevText = rangefinder && elev !== null ? `+${elev.toFixed(1)} MIL` : DASH;
  const driftText =
    windMeter && drift !== null
      ? `${Math.abs(drift).toFixed(1)} MIL ${drift >= 0 ? "R" : "L"}`
      : DASH;
  return (
    <HudCard label="Range" className={className}>
      <p className="type-heading text-ink">{rangefinder && range !== null ? `${range} m` : DASH}</p>
      <p className="type-mono whitespace-pre text-accent">{`ELEVATION  ${elevText}`}</p>
      <p className="type-mono whitespace-pre text-accent">{`WIND DRIFT  ${driftText}`}</p>
    </HudCard>
  );
}
