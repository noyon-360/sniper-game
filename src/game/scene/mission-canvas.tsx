"use client";

import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import { getArea } from "@/game/data/areas";
import { getLighting, getSceneLayout } from "@/game/data/scenes";
import type { AreaId, TimeOfDay } from "@/game/data/types";
import { createHeightFn, scatterTrees, sniperEye } from "@/game/systems/terrain";
import { BASE_FOV_DEG } from "@/lib/constants";
import { CameraRig } from "./camera-rig";
import { FpsProbe } from "./fps-probe";
import { Props } from "./props";
import { SkyAndLights } from "./sky";
import { Snow } from "./snow";
import { Terrain } from "./terrain";
import { Trees } from "./trees";

export interface MissionCanvasProps {
  areaId: AreaId;
  timeOfDay: TimeOfDay;
  debug?: boolean;
}

/**
 * The mission's 3D scene. Loaded client-only via next/dynamic so Three.js
 * never ships with the menu routes.
 */
export default function MissionCanvas({ areaId, timeOfDay, debug = false }: MissionCanvasProps) {
  const layout = getSceneLayout(areaId);
  const lighting = getLighting(timeOfDay);
  const area = getArea(areaId);

  const world = useMemo(() => {
    const heightAt = createHeightFn(layout.terrain);
    const { clearing } = layout.terrain;
    const clearingY = heightAt(clearing.x, clearing.z);
    return {
      heightAt,
      trees: scatterTrees(layout, heightAt),
      eye: sniperEye(layout, heightAt),
      target: [clearing.x, clearingY + 1.5, clearing.z] as const,
      snowCenter: [clearing.x, clearingY, clearing.z] as const,
    };
  }, [layout]);

  // Placeholder wind until the wind model lands in M4: steady, from the left (+X).
  const wind = useMemo(() => [area.baseWindMps, 0, 0] as const, [area.baseWindMps]);

  return (
    <Canvas
      camera={{ fov: BASE_FOV_DEG, near: 0.5, far: 4000, position: [...world.eye] }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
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
        wind={wind}
        color={lighting.snowColor}
      />
      <CameraRig eye={world.eye} target={world.target} />
      {debug && <FpsProbe />}
    </Canvas>
  );
}
