"use client";

import { useMissionStore } from "@/game/store/mission-store";
import { windEstimate, windFromDeg, windFromLabel } from "@/game/physics/wind";
import { HudCard } from "./hud-card";

/** Figma Wind Card (8:260). Precise with the Wind meter tool, else ±1 m/s. */
export function WindCard({ precise, className }: { precise: boolean; className?: string }) {
  const speed = useMissionStore((s) => windEstimate(s.hud.windSpeed, precise));
  const from = useMissionStore(
    (s) => Math.round(windFromDeg({ x: s.hud.windX, z: s.hud.windZ }) / 5) * 5,
  );
  const gusting = useMissionStore((s) => s.hud.gusting);
  return (
    <HudCard label="Wind" className={className}>
      <p className="type-heading text-info">{`${precise ? speed.toFixed(1) : `~${speed}`} m/s`}</p>
      <p className="text-ink-muted uppercase">
        {[`From ${windFromLabel(from)}`, `${from % 360}°`, ...(gusting ? ["Gusting"] : [])].join(
          " · ",
        )}
      </p>
    </HudCard>
  );
}
