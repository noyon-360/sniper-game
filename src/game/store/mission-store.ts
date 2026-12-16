import { create } from "zustand";
import type { HitZone } from "@/game/physics/ballistics";
import type { MarkResult, MissionOutcome } from "@/game/systems/mission-rules";
import type { MissionReport } from "@/game/systems/results";
import type { TargetDescription } from "@/game/systems/target";
import { stepZoomIndex } from "@/game/systems/scope";
import { AMMO_PER_MISSION } from "@/lib/constants";

/** Summary of the last shot for the HUD/debug overlay (event-driven). */
export interface ShotSummary {
  index: number;
  distanceM: number;
  flightTimeS: number;
  dropM: number;
  dropMil: number;
  driftM: number;
  driftMil: number;
  muzzleVelocity: number;
  hit: "terrain" | "none" | { id: string; zone: HitZone };
}

/** Throttled (≤ HUD_HZ) snapshot of fast-changing sim values. */
export interface HudSample {
  breath: number;
  breathHoldS: number;
  breathPenalty: boolean;
  holding: boolean;
  heartRate: number;
  windSpeed: number;
  windX: number;
  windZ: number;
  gusting: boolean;
  /** Seconds left on the mission clock. */
  timeLeft: number;
  /** Detection meter, 0–100. */
  detection: number;
  /** Rangefinder distance under the reticle (null: sky / out of range). */
  rangeM: number | null;
  /** Predicted impact vs. reticle in mils (x right, y down); null when no tool gives it. */
  impactMil: { x: number; y: number } | null;
}

/**
 * Transient in-mission UI state (not persisted). Per-frame values (camera
 * angles, sway) stay in the scene's sim ref; this store gets event-driven
 * values plus a throttled HUD sample.
 */
export interface MissionUiState {
  /** Mission seed; null until the screen has read `?seed=` (client only). */
  seed: number | null;
  pointerLocked: boolean;
  zoomSteps: number[];
  zoomIndex: number;
  /** Sampled ~2×/s for the debug readout. */
  fps: number;
  ammo: number;
  hud: HudSample;
  lastShot: ShotSummary | null;
  debugOverlay: boolean;
  /** Target description for this seed (briefing + target card). */
  description: TargetDescription | null;
  /** Outcome once revealed (the bullet has landed); null while active. */
  outcome: MissionOutcome | null;
  /** Data for the results screen, captured with the outcome. */
  report: MissionReport | null;
  spotter: { text: string; index: number } | null;
  /** Latest mark attempt; `n` increments so the toast re-triggers. */
  mark: { result: MarkResult; n: number } | null;
  /** The player has locked the pointer at least once (Esc after that = pause). */
  started: boolean;
  /** Tab held: tactical map overlay. */
  mapOpen: boolean;
  setStarted: () => void;
  setMapOpen: (open: boolean) => void;
  /** Pick a seed before the mission (briefing) so the target can be described. */
  prepare: (seed: number, description: TargetDescription) => void;
  begin: (seed: number, description: TargetDescription) => void;
  setOutcome: (outcome: MissionOutcome, report: MissionReport) => void;
  setSpotter: (text: string, index: number) => void;
  setMark: (result: MarkResult) => void;
  setPointerLocked: (locked: boolean) => void;
  setZoomSteps: (steps: number[]) => void;
  stepZoom: (direction: 1 | -1) => void;
  setFps: (fps: number) => void;
  setHud: (hud: HudSample) => void;
  recordShot: (shot: ShotSummary, ammoLeft: number) => void;
  toggleDebugOverlay: () => void;
}

const INITIAL_HUD: HudSample = {
  breath: 1,
  breathHoldS: 0,
  breathPenalty: false,
  holding: false,
  heartRate: 70,
  windSpeed: 0,
  windX: 0,
  windZ: 0,
  gusting: false,
  timeLeft: 0,
  detection: 0,
  rangeM: null,
  impactMil: null,
};

export const useMissionStore = create<MissionUiState>()((set) => ({
  seed: null,
  pointerLocked: false,
  zoomSteps: [1],
  zoomIndex: 0,
  fps: 0,
  ammo: AMMO_PER_MISSION,
  hud: INITIAL_HUD,
  lastShot: null,
  debugOverlay: false,
  description: null,
  outcome: null,
  report: null,
  spotter: null,
  mark: null,
  started: false,
  mapOpen: false,
  setStarted: () => set({ started: true }),
  setMapOpen: (mapOpen) => set({ mapOpen }),
  prepare: (seed, description) => set({ seed, description }),
  begin: (seed, description) =>
    set({
      seed,
      description,
      ammo: AMMO_PER_MISSION,
      lastShot: null,
      hud: INITIAL_HUD,
      outcome: null,
      report: null,
      spotter: null,
      mark: null,
      started: false,
      mapOpen: false,
    }),
  setOutcome: (outcome, report) => set({ outcome, report }),
  setSpotter: (text, index) => set({ spotter: { text, index } }),
  setMark: (result) => set((s) => ({ mark: { result, n: (s.mark?.n ?? 0) + 1 } })),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  setZoomSteps: (zoomSteps) => set({ zoomSteps, zoomIndex: zoomSteps.length - 1 }),
  stepZoom: (direction) =>
    set((s) => ({ zoomIndex: stepZoomIndex(s.zoomIndex, direction, s.zoomSteps.length) })),
  setFps: (fps) => set({ fps }),
  setHud: (hud) => set({ hud }),
  recordShot: (lastShot, ammo) => set({ lastShot, ammo }),
  toggleDebugOverlay: () => set((s) => ({ debugOverlay: !s.debugOverlay })),
}));

export const currentZoom = (s: Pick<MissionUiState, "zoomSteps" | "zoomIndex">): number =>
  s.zoomSteps[s.zoomIndex] ?? 1;
