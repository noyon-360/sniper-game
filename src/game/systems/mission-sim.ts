import { createWind, sampleWind, type WindModel, type WindSample } from "@/game/physics/wind";
import { AMMO_PER_MISSION, RECOIL_RAD } from "@/lib/constants";
import {
  aimOffset,
  breathSwayMultiplier,
  FULL_BREATH,
  heartRate,
  stepBreath,
  type AimProfile,
  type BreathState,
} from "./aim";
import type { LookAngles } from "./scope";
import { canFire } from "./shooting";

/**
 * Mutable per-frame mission state. Lives in a ref inside the scene and is
 * advanced by `stepMissionSim` each frame — never in React state.
 */
export interface MissionSim {
  seed: number;
  /** Simulation time, seconds (pauses with the game). */
  t: number;
  wind: WindModel;
  windNow: WindSample;
  breath: BreathState;
  /** Shift is held. */
  holdInput: boolean;
  /** Smoothed sway multiplier (eases between breath states). */
  swayMul: number;
  bpm: number;
  /** Player look angles (mouse). */
  look: LookAngles;
  /** Sway + heartbeat offset added on top of `look`. */
  offset: LookAngles;
  /** Visual recoil kick (pitch up), decays to 0. */
  recoil: number;
  fireQueued: boolean;
  lastFireT: number;
  shotIndex: number;
  ammo: number;
}

const RECOIL_DECAY = 6;
const SWAY_EASE = 6;

export function createMissionSim(seed: number, baseWindMps: number, look: LookAngles): MissionSim {
  const wind = createWind(seed, baseWindMps);
  return {
    seed,
    t: 0,
    wind,
    windNow: sampleWind(wind, 0),
    breath: FULL_BREATH,
    holdInput: false,
    swayMul: 1,
    bpm: heartRate(FULL_BREATH),
    look,
    offset: { yaw: 0, pitch: 0 },
    recoil: 0,
    fireQueued: false,
    lastFireT: -Infinity,
    shotIndex: 0,
    ammo: AMMO_PER_MISSION,
  };
}

export function stepMissionSim(sim: MissionSim, dt: number, profile: AimProfile): void {
  sim.t += dt;
  sim.windNow = sampleWind(sim.wind, sim.t);
  sim.breath = stepBreath(sim.breath, sim.holdInput, dt, profile.maxHoldS);
  const target = breathSwayMultiplier(sim.breath);
  sim.swayMul += (target - sim.swayMul) * Math.min(1, dt * SWAY_EASE);
  sim.bpm = heartRate(sim.breath);
  sim.offset = aimOffset(sim.t, profile, sim.swayMul, sim.bpm);
  sim.recoil *= Math.exp(-dt * RECOIL_DECAY);
}

/** Where the reticle actually points: look + sway (recoil is visual, after the shot). */
export function viewAngles(sim: MissionSim): LookAngles {
  return { yaw: sim.look.yaw + sim.offset.yaw, pitch: sim.look.pitch + sim.offset.pitch };
}

export function setLook(sim: MissionSim, look: LookAngles): void {
  sim.look = look;
}

export function setHoldInput(sim: MissionSim, holding: boolean): void {
  sim.holdInput = holding;
}

export function queueFire(sim: MissionSim): void {
  sim.fireQueued = true;
}

/**
 * Consumes a queued trigger pull. Returns the shot index if a round was fired
 * (bolt cycled and ammo left), else null.
 */
export function consumeFire(sim: MissionSim): number | null {
  if (!sim.fireQueued) return null;
  sim.fireQueued = false;
  if (!canFire(sim.t, sim.lastFireT, sim.ammo)) return null;
  sim.lastFireT = sim.t;
  sim.ammo -= 1;
  sim.recoil += RECOIL_RAD;
  return sim.shotIndex++;
}
