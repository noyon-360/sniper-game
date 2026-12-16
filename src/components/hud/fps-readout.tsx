"use client";

import { useMissionStore } from "@/game/store/mission-store";
import { cn } from "@/lib/cn";

/** Debug frame-rate readout (enable with ?debug=1). */
export function FpsReadout() {
  const fps = useMissionStore((s) => s.fps);
  return (
    <p
      className={cn(
        "pointer-events-none absolute top-2 right-2 rounded-sm bg-surface px-2 py-1 type-mono",
        fps >= 55 ? "text-success" : fps >= 40 ? "text-accent" : "text-danger",
      )}
    >
      {`${fps} FPS`}
    </p>
  );
}
