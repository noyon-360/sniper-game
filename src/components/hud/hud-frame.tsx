"use client";

import type { ReactNode } from "react";
import { HUD_FRAME, useHudScale } from "@/lib/use-hud-scale";

/**
 * A 1440×900 layer (the Figma frame) scaled uniformly and centred, so HUD
 * cards keep their Figma positions at any viewport size. Children position
 * themselves absolutely in frame pixels.
 */
export function HudFrame({ children }: { children: ReactNode }) {
  const scale = useHudScale();
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <div
        className="relative shrink-0"
        style={{ width: HUD_FRAME.width, height: HUD_FRAME.height, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}
