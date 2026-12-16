import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Quality = "low" | "high";

/** Player settings, persisted to localStorage. */
export interface SettingsState {
  /** Look sensitivity multiplier, 0.3–2. */
  sensitivity: number;
  /** Master volume, 0–1. */
  volume: number;
  quality: Quality;
  setSensitivity: (v: number) => void;
  setVolume: (v: number) => void;
  setQuality: (q: Quality) => void;
}

export const SENSITIVITY_RANGE = { min: 0.3, max: 2, step: 0.1 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      sensitivity: 1,
      volume: 0.7,
      quality: "high",
      setSensitivity: (v) =>
        set({ sensitivity: clamp(v, SENSITIVITY_RANGE.min, SENSITIVITY_RANGE.max) }),
      setVolume: (v) => set({ volume: clamp(v, 0, 1) }),
      setQuality: (quality) => set({ quality }),
    }),
    { name: "og-settings", version: 1, skipHydration: true },
  ),
);
