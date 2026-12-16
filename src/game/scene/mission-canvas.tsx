"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { getArea } from "@/game/data/areas";
import { getMission } from "@/game/data/missions";
import { getOperator } from "@/game/data/operators";
import { getTool } from "@/game/data/tools";
import { resolveParts } from "@/game/data/parts";
import { BASE_RIFLE_STATS } from "@/game/data/progression";
import { getLighting, getSceneLayout } from "@/game/data/scenes";
import type { AreaId, PartSlot, TimeOfDay } from "@/game/data/types";
import { aimProfile } from "@/game/systems/aim";
import { computeRifleStats } from "@/game/systems/loadout-stats";
import { buildWaypointGraph, createCrowd } from "@/game/systems/crowd";
import type { DetectionProfile } from "@/game/systems/detection";
import { buildHoldTable } from "@/game/systems/rangefinder";
import { useSettingsStore } from "@/game/store/settings-store";
import { createMissionSim, type MissionSim } from "@/game/systems/mission-sim";
import { aimAnglesTo, type LookLimits } from "@/game/systems/scope";
import { ballisticProfile } from "@/game/systems/shooting";
import { generateCrowd } from "@/game/systems/target";
import { createHeightFn, scatterTrees, sniperEye } from "@/game/systems/terrain";
import { BASE_FOV_DEG, PITCH_MAX_DEG, PITCH_MIN_DEG, YAW_LIMIT_DEG } from "@/lib/constants";
import { CameraRig } from "./camera-rig";
import { CrowdView } from "./crowd-view";
import { FpsProbe } from "./fps-probe";
import { Props } from "./props";
import { Shooter } from "./shooter";
import { SimDriver } from "./sim-driver";
import { SkyAndLights } from "./sky";
import { Snow } from "./snow";
import { Terrain } from "./terrain";
import { Trees } from "./trees";

const DEG = Math.PI / 180;

export interface MissionCanvasProps {
  areaId: AreaId;
  timeOfDay: TimeOfDay;
  missionId: string;
  seed: number;
  /** Equipped tool ids (spotter hints need "spotter-scope"). */
  toolIds: readonly string[];
  operatorId: string;
  partIds: Partial<Record<PartSlot, string>>;
  debug?: boolean;
}

/**
 * The mission's 3D scene. Loaded client-only via next/dynamic so Three.js
 * never ships with the menu routes. Remount (key) to restart with a new seed.
 */
export default function MissionCanvas({
  areaId,
  timeOfDay,
  missionId,
  seed,
  toolIds,
  operatorId,
  partIds,
  debug = false,
}: MissionCanvasProps) {
  const layout = getSceneLayout(areaId);
  const lighting = getLighting(timeOfDay);
  const area = getArea(areaId);
  const mission = getMission(missionId);

  const world = useMemo(() => {
    const heightAt = createHeightFn(layout.terrain);
    const { clearing } = layout.terrain;
    const clearingY = heightAt(clearing.x, clearing.z);
    const eye = sniperEye(layout, heightAt);
    const initialLook = aimAnglesTo(eye, [clearing.x, clearingY + 1.5, clearing.z]);
    const limits: LookLimits = {
      yawCenter: initialLook.yaw,
      yawRange: YAW_LIMIT_DEG * DEG,
      pitchMin: PITCH_MIN_DEG * DEG,
      pitchMax: PITCH_MAX_DEG * DEG,
    };
    return {
      heightAt,
      trees: scatterTrees(layout, heightAt),
      eye,
      initialLook,
      limits,
      clearingY,
      graph: buildWaypointGraph(layout),
      snowCenter: [clearing.x, clearingY, clearing.z] as const,
    };
  }, [layout]);

  const { aim, ballistics, detection, holdTable } = useMemo(() => {
    const resolved = resolveParts(partIds);
    const parts = Object.values(resolved);
    const stats = computeRifleStats(BASE_RIFLE_STATS, parts);
    const op = getOperator(operatorId);
    const b = ballisticProfile(stats, parts);
    const detectionMul = toolIds.reduce((m, id) => m * (getTool(id)?.detectionMul ?? 1), 1);
    const det: DetectionProfile = {
      suppressed: b.suppressed,
      noise: stats.noise,
      scopeGlint: resolved.scope.mods.glint ?? 0,
      sunGlint: lighting.scopeGlint,
      multiplier: detectionMul,
    };
    return {
      detection: det,
      holdTable: buildHoldTable(b),
      aim: aimProfile({
        rifleStability: stats.stability,
        rifleWeight: stats.weight,
        steadiness: op.attributes.steadiness,
        stamina: op.attributes.stamina,
        coldEffect: area.conditions.coldEffect,
        coldSteadinessBonus: op.passive.coldSteadinessBonus,
      }),
      ballistics: b,
    };
  }, [partIds, operatorId, area, toolIds, lighting]);

  const params = useMemo(
    () => ({ aim, detection, timeLimitS: mission.timeLimitSec }),
    [aim, detection, mission.timeLimitSec],
  );
  const tools = useMemo(
    () => ({
      rangefinder: toolIds.includes("rangefinder"),
      windMeter: toolIds.includes("wind-meter"),
    }),
    [toolIds],
  );
  const quality = useSettingsStore((s) => s.quality);

  // Seed and start look are fixed for this mount; the parent remounts on a new seed.
  const simRef = useRef<MissionSim>(null as unknown as MissionSim);
  const generated = useMemo(
    () => generateCrowd(seed, mission.crowdSize),
    [seed, mission.crowdSize],
  );
  simRef.current ??= createMissionSim({
    seed,
    baseWindMps: area.baseWindMps,
    look: world.initialLook,
    eye: world.eye,
    crowd: createCrowd(seed, generated.appearances, world.graph, world.clearingY),
    targetId: `npc-${generated.targetIndex}`,
  });
  // QA hook: with ?debug the live sim is reachable from the console / test scripts.
  useEffect(() => {
    if (!debug) return;
    const w = window as unknown as { __ogSim?: MissionSim };
    w.__ogSim = simRef.current;
    return () => {
      delete w.__ogSim;
    };
  }, [debug]);

  const spotter = useMemo(
    () =>
      toolIds.includes("spotter-scope")
        ? { clearing: layout.terrain.clearing, description: generated.description }
        : null,
    [toolIds, layout, generated],
  );

  return (
    <Canvas
      // Antialiasing is fixed at context creation, so a quality change remounts the canvas (the sim lives above it).
      key={quality}
      camera={{ fov: BASE_FOV_DEG, near: 0.5, far: 4000, position: [...world.eye] }}
      dpr={quality === "high" ? [1, 1.5] : 1}
      gl={{ antialias: quality === "high", powerPreference: "high-performance" }}
    >
      <SimDriver
        simRef={simRef}
        params={params}
        heightAt={world.heightAt}
        holdTable={holdTable}
        tools={tools}
        spotter={spotter}
      />
      <SkyAndLights lighting={lighting} />
      <Terrain
        config={layout.terrain}
        heightAt={world.heightAt}
        lowColor={lighting.terrainLow}
        highColor={lighting.terrainHigh}
      />
      <Trees trees={world.trees} />
      <Props layout={layout} heightAt={world.heightAt} />
      <CrowdView
        simRef={simRef}
        appearances={generated.appearances}
        detailed={quality === "high"}
      />
      <Snow
        count={quality === "high" ? layout.snow.count : Math.round(layout.snow.count / 2)}
        center={world.snowCenter}
        box={layout.snow.box}
        simRef={simRef}
        color={lighting.snowColor}
      />
      <CameraRig simRef={simRef} eye={world.eye} limits={world.limits} />
      <Shooter
        simRef={simRef}
        eye={world.eye}
        ballistics={ballistics}
        heightAt={world.heightAt}
        detection={detection}
      />
      {debug && <FpsProbe />}
    </Canvas>
  );
}
