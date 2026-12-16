import {
  shotMetrics,
  simulateShot,
  type ShotMetrics,
  type ShotResult,
} from "@/game/physics/ballistics";
import { createWind, sampleWind, type WindModel, type WindSample } from "@/game/physics/wind";
import { AMMO_PER_MISSION, DETECTION_WRONG_MARK, RECOIL_RAD } from "@/lib/constants";
import { createRng } from "@/lib/random";
import {
  aimOffset,
  breathSwayMultiplier,
  FULL_BREATH,
  heartRate,
  stepBreath,
  type AimProfile,
  type BreathState,
} from "./aim";
import { crowdCapsules, pickNpc, stepCrowd, type CrowdState } from "./crowd";
import {
  addDetection,
  INITIAL_DETECTION,
  isCompromised,
  shotDetection,
  stepDetection,
  type DetectionProfile,
  type DetectionState,
} from "./detection";
import {
  failMission,
  INITIAL_OUTCOME,
  resolveMark,
  resolveShot,
  tickOutcome,
  type MarkResult,
  type MissionOutcome,
  type ShotEffect,
} from "./mission-rules";
import { forwardFromAngles, type LookAngles } from "./scope";
import { applyDispersion, canFire, type BallisticProfile } from "./shooting";

/** Mark (E) tolerance and reach (MVP_PROMPT §6.8). */
export const MARK_MAX_ANGLE_RAD = (2 * Math.PI) / 180;
export const MARK_MAX_RANGE_M = 600;

/**
 * Mutable per-frame mission state. Lives in a ref inside the scene and is
 * advanced by `stepMissionSim` each frame — never in React state.
 */
export interface MissionSim {
  seed: number;
  /** Simulation time, seconds (pauses with the game). */
  t: number;
  eye: readonly [number, number, number];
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
  markQueued: boolean;
  lastFireT: number;
  shotIndex: number;
  ammo: number;
  crowd: CrowdState | null;
  targetId: string;
  outcome: MissionOutcome;
  /** Correctly marked NPC (highlighted). */
  markedId: string | null;
  lastMark: { result: MarkResult; t: number } | null;
  detection: DetectionState;
  /** Every round fired, for the results screen and replay. */
  shots: ShotRecord[];
  /** Current scope magnification (fed from the UI store each frame). */
  zoom: number;
}

export interface ShotRecord {
  path: [number, number, number][];
  distanceM: number;
  flightTimeS: number;
  dropMil: number;
  driftMil: number;
  hit: ShotResult["hit"];
}

/** Per-mission constants the sim needs each step. */
export interface SimParams {
  aim: AimProfile;
  detection: DetectionProfile;
  timeLimitS: number;
}

export interface MissionSimInit {
  seed: number;
  baseWindMps: number;
  look: LookAngles;
  eye: readonly [number, number, number];
  crowd?: CrowdState | null;
  targetId?: string;
}

const RECOIL_DECAY = 6;
const SWAY_EASE = 6;

export function createMissionSim(init: MissionSimInit): MissionSim {
  const wind = createWind(init.seed, init.baseWindMps);
  return {
    seed: init.seed,
    t: 0,
    eye: init.eye,
    wind,
    windNow: sampleWind(wind, 0),
    breath: FULL_BREATH,
    holdInput: false,
    swayMul: 1,
    bpm: heartRate(FULL_BREATH),
    look: init.look,
    offset: { yaw: 0, pitch: 0 },
    recoil: 0,
    fireQueued: false,
    markQueued: false,
    lastFireT: -Infinity,
    shotIndex: 0,
    ammo: AMMO_PER_MISSION,
    crowd: init.crowd ?? null,
    targetId: init.targetId ?? "",
    outcome: INITIAL_OUTCOME,
    markedId: null,
    lastMark: null,
    detection: INITIAL_DETECTION,
    shots: [],
    zoom: 1,
  };
}

export function stepMissionSim(sim: MissionSim, dt: number, params: SimParams): void {
  const profile = params.aim;
  sim.t += dt;
  sim.windNow = sampleWind(sim.wind, sim.t);
  sim.breath = stepBreath(sim.breath, sim.holdInput, dt, profile.maxHoldS);
  const target = breathSwayMultiplier(sim.breath);
  sim.swayMul += (target - sim.swayMul) * Math.min(1, dt * SWAY_EASE);
  sim.bpm = heartRate(sim.breath, sim.detection.level / 100);
  sim.offset = aimOffset(sim.t, profile, sim.swayMul, sim.bpm);
  sim.recoil *= Math.exp(-dt * RECOIL_DECAY);
  if (sim.crowd) stepCrowd(sim.crowd, dt);
  sim.outcome = tickOutcome(sim.outcome, sim.t);
  if (sim.markQueued) {
    sim.markQueued = false;
    markAtReticle(sim);
  }
  if (isActive(sim)) {
    sim.detection = stepDetection(sim.detection, dt, sim.t, params.detection, sim.zoom);
    if (isCompromised(sim.detection)) sim.outcome = failMission(sim.outcome, "compromised", sim.t);
    if (sim.t >= params.timeLimitS) sim.outcome = failMission(sim.outcome, "timeout", sim.t);
  }
}

export function setZoom(sim: MissionSim, zoom: number): void {
  sim.zoom = zoom;
}

export function timeLeft(sim: MissionSim, params: Pick<SimParams, "timeLimitS">): number {
  return Math.max(0, params.timeLimitS - sim.t);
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

export function queueMark(sim: MissionSim): void {
  sim.markQueued = true;
}

export function isActive(sim: MissionSim): boolean {
  return sim.outcome.status === "active";
}

/**
 * Consumes a queued trigger pull. Returns the shot index if a round was fired
 * (mission active, bolt cycled and ammo left), else null.
 */
export function consumeFire(sim: MissionSim): number | null {
  if (!sim.fireQueued) return null;
  sim.fireQueued = false;
  if (!isActive(sim) || !canFire(sim.t, sim.lastFireT, sim.ammo)) return null;
  sim.lastFireT = sim.t;
  sim.ammo -= 1;
  sim.recoil += RECOIL_RAD;
  return sim.shotIndex++;
}

function markAtReticle(sim: MissionSim): void {
  if (!sim.crowd || !isActive(sim)) return;
  const dir = forwardFromAngles(viewAngles(sim));
  const npc = pickNpc(sim.crowd, sim.eye, dir, MARK_MAX_ANGLE_RAD, MARK_MAX_RANGE_M);
  const { outcome, result } = resolveMark(sim.outcome, npc?.id ?? null, sim.targetId);
  sim.outcome = outcome;
  if (result === "correct") sim.markedId = sim.targetId;
  // The crowd notices odd behaviour.
  if (result === "wrong") sim.detection = addDetection(sim.detection, DETECTION_WRONG_MARK, sim.t);
  sim.lastMark = { result, t: sim.t };
}

export interface FiredShot {
  index: number;
  aimDir: [number, number, number];
  result: ShotResult;
  metrics: ShotMetrics;
  effect: ShotEffect;
}

/**
 * Fires a queued shot if possible: seeded dispersion, ballistic simulation
 * against terrain and the crowd, then the mission rules. NPC reactions are
 * scheduled for when the bullet arrives.
 */
export function fireShot(
  sim: MissionSim,
  ballistics: BallisticProfile,
  heightAt: (x: number, z: number) => number,
  detection?: DetectionProfile,
): FiredShot | null {
  // Aim direction is read before consumeFire adds recoil.
  const aimDir = forwardFromAngles(viewAngles(sim));
  const index = consumeFire(sim);
  if (index === null) return null;
  const dir = applyDispersion(
    aimDir,
    ballistics.dispersionRad,
    createRng((sim.seed + 7919 * (index + 1)) >>> 0),
  );
  const w = sim.windNow;
  const result = simulateShot({
    origin: sim.eye,
    direction: dir,
    muzzleVelocity: ballistics.muzzleVelocity,
    dragK: ballistics.dragK,
    wind: [w.x * ballistics.windGain, 0, w.z * ballistics.windGain],
    heightAt,
    targets: sim.crowd ? crowdCapsules(sim.crowd) : [],
  });
  const arriveAt = sim.t + result.flightTime;
  if (detection) sim.detection = addDetection(sim.detection, shotDetection(detection), sim.t);
  const { outcome, effect } = resolveShot(
    sim.outcome,
    result.hit,
    sim.targetId,
    arriveAt,
    sim.ammo,
  );
  sim.outcome = outcome;

  if (sim.crowd && result.hit?.kind === "target") {
    const hitId = result.hit.id;
    const npc = sim.crowd.npcs.find((n) => n.id === hitId);
    if (npc) {
      npc.scheduled = {
        at: sim.crowd.t + result.flightTime,
        kind: effect === "target-wounded" ? "flee" : "down",
      };
    }
  }
  const metrics = shotMetrics(sim.eye, aimDir, result.end);
  sim.shots.push({
    path: result.path,
    distanceM: result.distance,
    flightTimeS: result.flightTime,
    dropMil: metrics.dropMil,
    driftMil: metrics.driftMil,
    hit: result.hit,
  });
  return { index, aimDir, result, metrics, effect };
}
