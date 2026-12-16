"use client";

import { StatBar } from "@/components/ui/stat-bar";
import { useMissionStore } from "@/game/store/mission-store";
import { detectionLabel } from "@/game/systems/detection";
import { HudCard } from "./hud-card";

/** Figma Detection Card (8:286). */
export function DetectionCard({ className }: { className?: string }) {
  const level = useMissionStore((s) => Math.round(s.hud.detection));
  const label = detectionLabel(level);
  return (
    <HudCard label="Detection" className={className}>
      <StatBar
        label="Alert"
        value={level}
        display={label}
        tone={level >= 85 ? "danger" : "accent"}
        instant
      />
    </HudCard>
  );
}
