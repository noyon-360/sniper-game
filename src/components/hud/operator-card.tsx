"use client";

import { StatBar } from "@/components/ui/stat-bar";
import { useMissionStore } from "@/game/store/mission-store";
import { HudCard } from "./hud-card";

/** Figma Operator Card (8:272): breath hold bar + heart rate. Updates at HUD_HZ. */
export function OperatorCard({ className }: { className?: string }) {
  const breath = useMissionStore((s) => s.hud.breath);
  const holdS = useMissionStore((s) => s.hud.breathHoldS);
  const penalty = useMissionStore((s) => s.hud.breathPenalty);
  const bpm = useMissionStore((s) => s.hud.heartRate);
  return (
    <HudCard label="Breath" className={className}>
      <StatBar
        label={penalty ? "Recover" : "Hold"}
        value={breath * 100}
        display={`${holdS.toFixed(1)} s`}
        tone={penalty ? "danger" : "accent"}
        instant
      />
      <h2 className="type-label text-ink-muted">Heart rate</h2>
      <p className="type-heading text-ink">{`${bpm} BPM`}</p>
    </HudCard>
  );
}
