"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef } from "react";
import { AmmoCard } from "@/components/hud/ammo-card";
import { ClickToAim } from "@/components/hud/click-to-aim";
import { ConditionsCard } from "@/components/hud/conditions-card";
import { DetectionCard } from "@/components/hud/detection-card";
import { ControlsHint } from "@/components/hud/controls-hint";
import { DebugOverlay } from "@/components/hud/debug-overlay";
import { FpsReadout } from "@/components/hud/fps-readout";
import { HudFrame } from "@/components/hud/hud-frame";
import { MarkToast } from "@/components/hud/mark-toast";
import { Minimap } from "@/components/hud/minimap";
import { ObjectiveBar } from "@/components/hud/objective-bar";
import { PauseMenu } from "@/components/hud/pause-menu";
import { RangeCard } from "@/components/hud/range-card";
import { MissionBanner } from "@/components/hud/mission-banner";
import { MissionLoading } from "@/components/hud/mission-loading";
import { MissionNotice } from "@/components/hud/mission-notice";
import { SceneErrorBoundary } from "@/components/hud/scene-error-boundary";
import { OperatorCard } from "@/components/hud/operator-card";
import { ScopeOverlay } from "@/components/hud/scope-overlay";
import { SpotterCallout } from "@/components/hud/spotter-callout";
import { TabMap } from "@/components/hud/tab-map";
import { TargetCard } from "@/components/hud/target-card";
import { WindCard } from "@/components/hud/wind-card";
import { getArea } from "@/game/data/areas";
import { getMission } from "@/game/data/missions";
import { resolveParts } from "@/game/data/parts";
import { SKILL_BRANCHES } from "@/game/data/progression";
import { getLighting } from "@/game/data/scenes";
import { useLoadoutStore } from "@/game/store/loadout-store";
import { useMissionStore } from "@/game/store/mission-store";
import { useProfileStore } from "@/game/store/profile-store";
import { buildMissionResult } from "@/game/systems/results";
import { computeScore } from "@/game/systems/scoring";
import { useSelectionStore } from "@/game/store/selection-store";
import { zoomSteps } from "@/game/systems/scope";
import { generateCrowd } from "@/game/systems/target";
import { parseSeed } from "@/lib/random";
import { useQueryFlag } from "@/lib/use-query-flag";
import { useWebGLSupport } from "@/lib/use-webgl-support";

const MissionCanvas = dynamic(() => import("@/game/scene/mission-canvas"), {
  ssr: false,
  loading: () => <MissionLoading />,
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
  const report = useMissionStore((s) => s.report);
  const spotter = useMissionStore((s) => s.spotter);
  const mark = useMissionStore((s) => s.mark);
  const started = useMissionStore((s) => s.started);
  const mapOpen = useMissionStore((s) => s.mapOpen);
  const debug = useQueryFlag("debug");
  const webgl = useWebGLSupport();
  const rootRef = useRef<HTMLDivElement>(null);
  const hasSpotter = tools.includes("spotter-scope");
  const mission = getMission(missionId);
  const area = getArea(areaId);
  const resolved = resolveParts(parts);
  const ammoDetail = [
    resolved.ammo.name,
    ...(resolved.muzzle.mods.suppressed ? ["Suppressed"] : []),
  ].join(" · ");
  const objective = mission.objectives.find((o) => o.kind === "primary")?.text ?? mission.name;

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

  // Apply rewards exactly once per finished mission.
  const recorded = useRef<object | null>(null);
  useEffect(() => {
    if (!report || recorded.current === report) return;
    recorded.current = report;
    const profile = useProfileStore.getState();
    const m = getMission(missionId);
    const score = computeScore({
      success: report.outcome.status === "success",
      reward: m.reward,
      detection: report.detection,
      markedCorrect: report.outcome.markedCorrect,
      timeUsedS: report.timeUsedS,
      firstShotHit: report.outcome.firstShotHit === true,
    });
    profile.recordResult(
      buildMissionResult({
        mission: m,
        report,
        score,
        xpBefore: profile.xp,
        skillPointsSpent: profile.skillPointsSpent,
        branches: SKILL_BRANCHES,
      }),
    );
  }, [report, missionId]);

  const retry = useCallback(() => start(parseSeed(null)), [start]);

  if (webgl === null) return <MissionLoading />;
  if (!webgl) {
    return (
      <MissionNotice title="3D not available">
        <p>
          This game needs WebGL, which your browser or device has turned off or does not support.
        </p>
        <p>Try an up-to-date Chrome, Edge or Firefox with hardware acceleration enabled.</p>
      </MissionNotice>
    );
  }

  return (
    <div ref={rootRef} className="fixed inset-0 overflow-hidden bg-canvas select-none">
      {seed !== null && (
        <SceneErrorBoundary>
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
        </SceneErrorBoundary>
      )}
      <ScopeOverlay />
      <HudFrame>
        {description && (
          <TargetCard description={description} className="absolute top-6 left-10 w-[420px]" />
        )}
        <ObjectiveBar objective={objective} className="absolute top-0 left-1/2 -translate-x-1/2" />
        <WindCard precise={tools.includes("wind-meter")} className="absolute top-[130px] left-10" />
        <RangeCard
          rangefinder={tools.includes("rangefinder")}
          windMeter={tools.includes("wind-meter")}
          className="absolute top-[330px] left-10"
        />
        <ConditionsCard
          temperatureC={area.temperatureC}
          humidityPct={area.humidityPct ?? 70}
          fog={getLighting(timeOfDay).fogLabel}
          className="absolute top-[560px] left-10"
        />
        <OperatorCard className="absolute top-[130px] left-[1160px]" />
        <AmmoCard detail={ammoDetail} className="absolute top-[360px] left-[1160px]" />
        <DetectionCard className="absolute top-[540px] left-[1160px]" />
        <Minimap
          layout={mission.minimap}
          className="absolute top-[730px] left-[1200px] w-[200px]"
        />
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
      {mapOpen && locked && <TabMap layout={mission.tacticalMap} />}
      {outcome ? (
        <MissionBanner outcome={outcome} onRetry={retry} />
      ) : locked ? null : started ? (
        <PauseMenu seed={seed} onResume={aim} onRestart={retry} />
      ) : (
        <ClickToAim onAim={aim} />
      )}
    </div>
  );
}
