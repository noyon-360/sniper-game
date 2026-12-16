"use client";

import { Canvas } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { getArea } from "@/game/data/areas";
import { getOperator } from "@/game/data/operators";
import { resolveParts } from "@/game/data/parts";
import { BASE_RIFLE_STATS } from "@/game/data/progression";
import { getLighting, getSceneLayout } from "@/game/data/scenes";
import type { AreaId, PartSlot, TimeOfDay } from "@/game/data/types";
import { aimProfile } from "@/game/systems/aim";
import { computeRifleStats } from "@/game/systems/loadout-stats";
import { createMissionSim, type MissionSim } from "@/game/systems/mission-sim";
import { aimAnglesTo, type LookLimits } from "@/game/systems/scope";
import { ballisticProfile } from "@/game/systems/shooting";
import { createHeightFn, scatterTrees, sniperEye } from "@/game/systems/terrain";
import { BASE_FOV_DEG, PITCH_MAX_DEG, PITCH_MIN_DEG, YAW_LIMIT_DEG } from "@/lib/constants";
import { CameraRig } from "./camera-rig";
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
  seed: number;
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
  seed,
  operatorId,
  partIds,
  debug = false,
}: MissionCanvasProps) {
  const layout = getSceneLayout(areaId);
  const lighting = getLighting(timeOfDay);
  const area = getArea(areaId);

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
      snowCenter: [clearing.x, clearingY, clearing.z] as const,
    };
  }, [layout]);

  const { aim, ballistics } = useMemo(() => {
    const parts = Object.values(resolveParts(partIds));
    const stats = computeRifleStats(BASE_RIFLE_STATS, parts);
    const op = getOperator(operatorId);
    return {
      aim: aimProfile({
        rifleStability: stats.stability,
        rifleWeight: stats.weight,
        steadiness: op.attributes.steadiness,
        stamina: op.attributes.stamina,
        coldEffect: area.conditions.coldEffect,
        coldSteadinessBonus: op.passive.coldSteadinessBonus,
      }),
      ballistics: ballisticProfile(stats, parts),
    };
  }, [partIds, operatorId, area]);

  // Seed and start look are fixed for this mount; the parent remounts on a new seed.
  const simRef = useRef<MissionSim>(null as unknown as MissionSim);
  simRef.current ??= createMissionSim(seed, area.baseWindMps, world.initialLook);

  return (
    <Canvas
      camera={{ fov: BASE_FOV_DEG, near: 0.5, far: 4000, position: [...world.eye] }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <SimDriver simRef={simRef} aim={aim} />
      <SkyAndLights lighting={lighting} />
      <Terrain
        config={layout.terrain}
        heightAt={world.heightAt}
        lowColor={lighting.terrainLow}
        highColor={lighting.terrainHigh}
      />
      <Trees trees={world.trees} />
      <Props layout={layout} heightAt={world.heightAt} />
      <Snow
        count={layout.snow.count}
        center={world.snowCenter}
        box={layout.snow.box}
        simRef={simRef}
        color={lighting.snowColor}
      />
      <CameraRig simRef={simRef} eye={world.eye} limits={world.limits} />
      <Shooter simRef={simRef} eye={world.eye} ballistics={ballistics} heightAt={world.heightAt} />
      {debug && <FpsProbe />}
    </Canvas>
  );
}
