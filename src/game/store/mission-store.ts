import { create } from "zustand";
import { stepZoomIndex } from "@/game/systems/scope";

/**
 * Transient in-mission UI state (not persisted). Only event-driven values live
 * here — pointer lock, zoom stop, a throttled FPS sample. Per-frame values
 * (camera angles, sway) stay in refs inside the scene.
 */
export interface MissionUiState {
  pointerLocked: boolean;
  zoomSteps: number[];
  zoomIndex: number;
  /** Sampled ~2×/s for the debug readout. */
  fps: number;
  setPointerLocked: (locked: boolean) => void;
  setZoomSteps: (steps: number[]) => void;
  stepZoom: (direction: 1 | -1) => void;
  setFps: (fps: number) => void;
}

export const useMissionStore = create<MissionUiState>()((set) => ({
  pointerLocked: false,
  zoomSteps: [1],
  zoomIndex: 0,
  fps: 0,
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  setZoomSteps: (zoomSteps) => set({ zoomSteps, zoomIndex: zoomSteps.length - 1 }),
  stepZoom: (direction) =>
    set((s) => ({ zoomIndex: stepZoomIndex(s.zoomIndex, direction, s.zoomSteps.length) })),
  setFps: (fps) => set({ fps }),
}));

export const currentZoom = (s: Pick<MissionUiState, "zoomSteps" | "zoomIndex">): number =>
  s.zoomSteps[s.zoomIndex] ?? 1;
