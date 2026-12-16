"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { useMissionStore } from "@/game/store/mission-store";
import type { AimProfile } from "@/game/systems/aim";
import {
  queueFire,
  setHoldInput,
  stepMissionSim,
  type MissionSim,
} from "@/game/systems/mission-sim";
import { HUD_HZ } from "@/lib/constants";

export interface SimDriverProps {
  simRef: RefObject<MissionSim>;
  aim: AimProfile;
}

/**
 * Advances the mission sim each frame (mounted first, so it runs before the
 * camera and shooter), maps input to sim intents, and pushes a throttled
 * snapshot to the HUD store.
 */
export function SimDriver({ simRef, aim }: SimDriverProps) {
  const hudAcc = useRef(0);

  useEffect(() => {
    const sim = () => simRef.current;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Backquote") {
        useMissionStore.getState().toggleDebugOverlay();
        return;
      }
      if (!document.pointerLockElement) return;
      if (e.key === "Shift") setHoldInput(sim(), true);
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        queueFire(sim());
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") setHoldInput(sim(), false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0 && document.pointerLockElement) queueFire(sim());
    };
    const release = () => setHoldInput(sim(), false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("blur", release);
    document.addEventListener("pointerlockchange", release);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("blur", release);
      document.removeEventListener("pointerlockchange", release);
    };
  }, [simRef]);

  useFrame((_, delta) => {
    const sim = simRef.current;
    // Clamp long frames (tab switch) so the sim never jumps.
    const dt = Math.min(delta, 0.1);
    stepMissionSim(sim, dt, aim);

    hudAcc.current += dt;
    if (hudAcc.current >= 1 / HUD_HZ) {
      hudAcc.current = 0;
      const { breath, windNow } = sim;
      useMissionStore.getState().setHud({
        breath: breath.charge,
        breathHoldS: breath.charge * aim.maxHoldS,
        breathPenalty: breath.penaltyS > 0,
        holding: breath.holding,
        heartRate: Math.round(sim.bpm),
        windSpeed: windNow.speed,
        windX: windNow.x,
        windZ: windNow.z,
        gusting: windNow.gusting,
      });
    }
  });

  return null;
}
