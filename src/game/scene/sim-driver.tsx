"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { stopAmbience, updateAmbience } from "@/lib/audio";
import { currentZoom, useMissionStore } from "@/game/store/mission-store";
import { useSettingsStore } from "@/game/store/settings-store";
import { crowdCapsules } from "@/game/systems/crowd";
import {
  queueFire,
  queueMark,
  setHoldInput,
  setZoom,
  stepMissionSim,
  timeLeft,
  viewAngles,
  type MissionSim,
  type SimParams,
} from "@/game/systems/mission-sim";
import {
  crosswind,
  predictedImpactMil,
  rangeAlongRay,
  type HoldTable,
} from "@/game/systems/rangefinder";
import { forwardFromAngles } from "@/game/systems/scope";
import { SPOTTER_HINT_TIMES_S, spotterHint } from "@/game/systems/spotter";
import type { TargetDescription } from "@/game/systems/target";
import { HUD_HZ } from "@/lib/constants";

export interface SimDriverProps {
  simRef: RefObject<MissionSim>;
  params: SimParams;
  heightAt: (x: number, z: number) => number;
  holdTable: HoldTable;
  tools: { rangefinder: boolean; windMeter: boolean };
  /** Spotter hints only when the Spotter tool is equipped. */
  spotter: { clearing: { x: number; z: number }; description: TargetDescription } | null;
}

/**
 * Advances the mission sim each frame (mounted first, so it runs before the
 * camera and shooter), maps input to sim intents, and pushes a throttled
 * snapshot to the HUD store. The sim is paused while the cursor is free
 * (Esc), until the outcome is shown.
 */
export function SimDriver({ simRef, params, heightAt, holdTable, tools, spotter }: SimDriverProps) {
  const hudAcc = useRef(Infinity);
  const hintIndex = useRef(0);
  const seenMarkT = useRef<number | null>(null);
  const revealed = useRef(false);

  useEffect(() => {
    const sim = () => simRef.current;
    const store = useMissionStore.getState;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Backquote") {
        store().toggleDebugOverlay();
        return;
      }
      if (!document.pointerLockElement) return;
      if (e.key === "Shift") setHoldInput(sim(), true);
      if (e.code === "KeyE" && !e.repeat) queueMark(sim());
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        queueFire(sim());
      }
      if (e.code === "Tab") {
        e.preventDefault();
        store().setMapOpen(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") setHoldInput(sim(), false);
      if (e.code === "Tab") store().setMapOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0 && document.pointerLockElement) queueFire(sim());
    };
    const release = () => {
      setHoldInput(sim(), false);
      store().setMapOpen(false);
    };
    const onLockChange = () => {
      if (document.pointerLockElement) store().setStarted();
      else release();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("blur", release);
    document.addEventListener("pointerlockchange", onLockChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("blur", release);
      document.removeEventListener("pointerlockchange", onLockChange);
      stopAmbience();
    };
  }, [simRef]);

  function pushHud(sim: MissionSim, store: ReturnType<typeof useMissionStore.getState>) {
    hudAcc.current = 0;
    const { breath, windNow } = sim;
    const dir = forwardFromAngles(viewAngles(sim));
    const range = rangeAlongRay(heightAt, sim.crowd ? crowdCapsules(sim.crowd) : [], sim.eye, dir);
    let impactMil: { x: number; y: number } | null = null;
    if (range !== null && (tools.rangefinder || tools.windMeter)) {
      const p = predictedImpactMil(holdTable, range, crosswind(windNow, dir));
      impactMil = { x: tools.windMeter ? p.x : 0, y: tools.rangefinder ? p.y : 0 };
    }
    store.setHud({
      breath: breath.charge,
      breathHoldS: breath.charge * params.aim.maxHoldS,
      breathPenalty: breath.penaltyS > 0,
      holding: breath.holding,
      heartRate: Math.round(sim.bpm),
      windSpeed: windNow.speed,
      windX: windNow.x,
      windZ: windNow.z,
      gusting: windNow.gusting,
      timeLeft: timeLeft(sim, params),
      detection: sim.detection.level,
      rangeM: range,
      impactMil,
    });
    updateAmbience({
      running: store.pointerLocked && !store.outcome,
      windMps: windNow.speed,
      heartBpm: sim.bpm,
      volume: useSettingsStore.getState().volume,
    });
  }

  useFrame((_, delta) => {
    const sim = simRef.current;
    const store = useMissionStore.getState();
    // Paused: cursor released before the outcome. Timers, crowd and detection freeze.
    if (!store.pointerLocked && !store.outcome) {
      if (hudAcc.current === Infinity) pushHud(sim, store);
      return;
    }
    // Clamp long frames (tab switch) so the sim never jumps.
    const dt = Math.min(delta, 0.1);
    setZoom(sim, currentZoom(store));
    stepMissionSim(sim, dt, params);

    // Reveal the outcome once the bullet has landed (or on timeout / compromise).
    const o = sim.outcome;
    if (!revealed.current && o.status !== "active" && o.revealAt !== null && sim.t >= o.revealAt) {
      revealed.current = true;
      store.setOutcome(o, {
        outcome: o,
        detection: sim.detection.level,
        timeUsedS: Math.min(sim.t, params.timeLimitS),
        shots: sim.shots,
        targetId: sim.targetId,
      });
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
    if (hudAcc.current >= 1 / HUD_HZ) pushHud(sim, store);
  });

  return null;
}
