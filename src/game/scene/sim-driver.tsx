"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { useMissionStore } from "@/game/store/mission-store";
import type { AimProfile } from "@/game/systems/aim";
import {
  queueFire,
  queueMark,
  setHoldInput,
  stepMissionSim,
  type MissionSim,
} from "@/game/systems/mission-sim";
import { SPOTTER_HINT_TIMES_S, spotterHint } from "@/game/systems/spotter";
import type { TargetDescription } from "@/game/systems/target";
import { HUD_HZ } from "@/lib/constants";

export interface SimDriverProps {
  simRef: RefObject<MissionSim>;
  aim: AimProfile;
  /** Spotter hints only when the Spotter tool is equipped. */
  spotter: { clearing: { x: number; z: number }; description: TargetDescription } | null;
}

/**
 * Advances the mission sim each frame (mounted first, so it runs before the
 * camera and shooter), maps input to sim intents, and pushes a throttled
 * snapshot to the HUD store.
 */
export function SimDriver({ simRef, aim, spotter }: SimDriverProps) {
  const hudAcc = useRef(0);
  const hintIndex = useRef(0);
  const seenMarkT = useRef<number | null>(null);
  const revealed = useRef(false);

  useEffect(() => {
    const sim = () => simRef.current;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Backquote") {
        useMissionStore.getState().toggleDebugOverlay();
        return;
      }
      if (!document.pointerLockElement) return;
      if (e.key === "Shift") setHoldInput(sim(), true);
      if (e.code === "KeyE" && !e.repeat) queueMark(sim());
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
    const store = useMissionStore.getState();

    // Reveal the outcome once the bullet has landed.
    const o = sim.outcome;
    if (!revealed.current && o.status !== "active" && o.revealAt !== null && sim.t >= o.revealAt) {
      revealed.current = true;
      store.setOutcome(o);
      if (document.pointerLockElement) document.exitPointerLock();
    }

    if (sim.lastMark && sim.lastMark.t !== seenMarkT.current) {
      seenMarkT.current = sim.lastMark.t;
      store.setMark(sim.lastMark.result);
    }

    const nextHint = SPOTTER_HINT_TIMES_S[hintIndex.current];
    if (
      spotter &&
      sim.crowd &&
      nextHint !== undefined &&
      sim.t >= nextHint &&
      o.status === "active"
    ) {
      const target = sim.crowd.npcs.find((n) => n.id === sim.targetId);
      if (target) {
        const text = spotterHint(hintIndex.current, {
          target: {
            x: target.x,
            z: target.z,
            heading: target.heading,
            moving: target.state === "walking" || target.state === "fleeing",
          },
          clearing: spotter.clearing,
          description: spotter.description,
        });
        store.setSpotter(text, hintIndex.current);
      }
      hintIndex.current++;
    }

    hudAcc.current += dt;
    if (hudAcc.current >= 1 / HUD_HZ) {
      hudAcc.current = 0;
      const { breath, windNow } = sim;
      store.setHud({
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
