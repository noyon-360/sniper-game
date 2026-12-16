"use client";

import { currentZoom, useMissionStore } from "@/game/store/mission-store";

/** Bottom-centre controls hint (Figma 8:308) plus current magnification. */
export function ControlsHint() {
  const zoom = useMissionStore(currentZoom);
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[22px] flex justify-center gap-6 type-label text-ink-muted">
      <span className="whitespace-pre">
        {"Shift hold breath  ·  Scroll zoom  ·  E mark  ·  Click fire  ·  Tab map"}
      </span>
      <span className="text-accent">{`Zoom ${zoom.toFixed(zoom % 1 ? 2 : 0)}x`}</span>
    </div>
  );
}
