"use client";

import { useMissionStore } from "@/game/store/mission-store";
import { AMMO_PER_MISSION } from "@/lib/constants";
import { HudCard } from "./hud-card";

/** Figma Ammo Card (8:282). */
export function AmmoCard({ detail, className }: { detail: string; className?: string }) {
  const ammo = useMissionStore((s) => s.ammo);
  return (
    <HudCard label="Ammo" className={className}>
      <p className={ammo === 0 ? "type-heading text-danger" : "type-heading text-accent"}>
        {`${ammo} / ${AMMO_PER_MISSION}`}
      </p>
      <p className="text-ink-muted uppercase">{detail}</p>
    </HudCard>
  );
}
