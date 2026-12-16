"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef } from "react";
import { ClickToAim } from "@/components/hud/click-to-aim";
import { ControlsHint } from "@/components/hud/controls-hint";
import { FpsReadout } from "@/components/hud/fps-readout";
import { ScopeOverlay } from "@/components/hud/scope-overlay";
import { resolveParts } from "@/game/data/parts";
import { useLoadoutStore } from "@/game/store/loadout-store";
import { useMissionStore } from "@/game/store/mission-store";
import { useSelectionStore } from "@/game/store/selection-store";
import { zoomSteps } from "@/game/systems/scope";
import { useQueryFlag } from "@/lib/use-query-flag";

const MissionCanvas = dynamic(() => import("@/game/scene/mission-canvas"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center">
      <p className="type-label text-ink-muted">Loading area…</p>
    </div>
  ),
});

/** Figma 06 In-Game Scope HUD (8:197) — M3: scene, scope and look/zoom. */
export function MissionScreen() {
  const areaId = useSelectionStore((s) => s.areaId);
  const timeOfDay = useSelectionStore((s) => s.timeOfDay);
  const scopeId = useLoadoutStore((s) => s.parts.scope);
  const locked = useMissionStore((s) => s.pointerLocked);
  const debug = useQueryFlag("debug");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const levels = resolveParts({ scope: scopeId }).scope.mods.zoomLevels;
    useMissionStore.getState().setZoomSteps(zoomSteps(levels));
  }, [scopeId]);

  // Release the cursor if the player navigates away mid-aim.
  useEffect(
    () => () => {
      if (document.pointerLockElement) document.exitPointerLock();
      useMissionStore.getState().setPointerLocked(false);
    },
    [],
  );

  const aim = useCallback(() => {
    // requestPointerLock may reject (e.g. re-locking too soon after Esc); the overlay stays up.
    void Promise.resolve(rootRef.current?.requestPointerLock()).catch(() => {});
  }, []);

  return (
    <div ref={rootRef} className="fixed inset-0 overflow-hidden bg-canvas select-none">
      <MissionCanvas areaId={areaId} timeOfDay={timeOfDay} debug={debug} />
      <ScopeOverlay />
      <ControlsHint />
      {debug && <FpsReadout />}
      {!locked && <ClickToAim onAim={aim} />}
    </div>
  );
}
