"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef } from "react";
import { ClickToAim } from "@/components/hud/click-to-aim";
import { ControlsHint } from "@/components/hud/controls-hint";
import { DebugOverlay } from "@/components/hud/debug-overlay";
import { FpsReadout } from "@/components/hud/fps-readout";
import { HudFrame } from "@/components/hud/hud-frame";
import { MarkToast } from "@/components/hud/mark-toast";
import { MissionBanner } from "@/components/hud/mission-banner";
import { OperatorCard } from "@/components/hud/operator-card";
import { ScopeOverlay } from "@/components/hud/scope-overlay";
import { SpotterCallout } from "@/components/hud/spotter-callout";
import { TargetCard } from "@/components/hud/target-card";
import { getMission } from "@/game/data/missions";
import { resolveParts } from "@/game/data/parts";
import { useLoadoutStore } from "@/game/store/loadout-store";
import { useMissionStore } from "@/game/store/mission-store";
import { useSelectionStore } from "@/game/store/selection-store";
import { zoomSteps } from "@/game/systems/scope";
import { generateCrowd } from "@/game/systems/target";
import { parseSeed } from "@/lib/random";
import { useQueryFlag } from "@/lib/use-query-flag";

const MissionCanvas = dynamic(() => import("@/game/scene/mission-canvas"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center">
      <p className="type-label text-ink-muted">Loading area…</p>
    </div>
  ),
});

/** Figma 06 In-Game Scope HUD (8:197). */
export function MissionScreen() {
  const areaId = useSelectionStore((s) => s.areaId);
  const timeOfDay = useSelectionStore((s) => s.timeOfDay);
  const operatorId = useSelectionStore((s) => s.operatorId);
  const missionId = useSelectionStore((s) => s.missionId);
  const parts = useLoadoutStore((s) => s.parts);
  const tools = useLoadoutStore((s) => s.tools);
  const seed = useMissionStore((s) => s.seed);
  const description = useMissionStore((s) => s.description);
  const locked = useMissionStore((s) => s.pointerLocked);
  const outcome = useMissionStore((s) => s.outcome);
  const spotter = useMissionStore((s) => s.spotter);
  const mark = useMissionStore((s) => s.mark);
  const debug = useQueryFlag("debug");
  const rootRef = useRef<HTMLDivElement>(null);
  const hasSpotter = tools.includes("spotter-scope");

  const start = useCallback(
    (s: number) =>
      useMissionStore
        .getState()
        .begin(s, generateCrowd(s, getMission(missionId).crowdSize).description),
    [missionId],
  );

  // `?seed=123` reproduces a run; else the seed picked at the briefing; else random.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("seed");
    const prepared = useMissionStore.getState().seed;
    start(fromUrl !== null || prepared === null ? parseSeed(fromUrl) : prepared);
  }, [start]);

  useEffect(() => {
    const levels = resolveParts({ scope: parts.scope }).scope.mods.zoomLevels;
    useMissionStore.getState().setZoomSteps(zoomSteps(levels));
  }, [parts.scope]);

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

  const retry = useCallback(() => start(parseSeed(null)), [start]);

  return (
    <div ref={rootRef} className="fixed inset-0 overflow-hidden bg-canvas select-none">
      {seed !== null && (
        <MissionCanvas
          key={seed}
          areaId={areaId}
          timeOfDay={timeOfDay}
          missionId={missionId}
          seed={seed}
          toolIds={tools}
          operatorId={operatorId}
          partIds={parts}
          debug={debug}
        />
      )}
      <ScopeOverlay />
      <HudFrame>
        {description && (
          <TargetCard description={description} className="absolute top-6 left-10 w-[420px]" />
        )}
        <OperatorCard className="absolute top-[130px] left-[1160px]" />
        {hasSpotter && (
          <SpotterCallout
            className="absolute top-[720px] left-10"
            text={spotter?.text ?? "On the glass. Read the description and take your time."}
          />
        )}
        {mark && (
          <MarkToast
            key={mark.n}
            result={mark.result}
            className="absolute top-[500px] left-1/2 -translate-x-1/2"
          />
        )}
        <DebugOverlay />
      </HudFrame>
      <ControlsHint />
      {debug && <FpsReadout />}
      {outcome ? (
        <MissionBanner outcome={outcome} onRetry={retry} />
      ) : (
        !locked && <ClickToAim onAim={aim} />
      )}
    </div>
  );
}
