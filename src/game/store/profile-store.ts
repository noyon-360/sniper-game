import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_PARTS, PARTS } from "@/game/data/parts";
import { STARTING_PROFILE } from "@/game/data/progression";
import type { MissionResult } from "@/game/data/types";

/** Parts a new profile owns: the default loadout plus everything free. */
const STARTER_PART_IDS = Array.from(
  new Set([...Object.values(DEFAULT_PARTS), ...PARTS.filter((p) => p.cost === 0).map((p) => p.id)]),
);

/**
 * Persistent player progress. Level and skill points are derived from `xp`
 * and `skillPointsSpent`, so the stored state can never disagree with itself.
 * Kept plain-JSON so a backend can take over later.
 */
export interface ProfileState {
  xp: number;
  cash: number;
  skillPointsSpent: number;
  ownedPartIds: string[];
  /** Most recent mission result (shown on the results screen; survives reload). */
  lastResult: MissionResult | null;
  addXp: (amount: number) => void;
  addCash: (amount: number) => void;
  /** Applies a finished mission's XP and cash and keeps it as `lastResult`. */
  recordResult: (result: MissionResult) => void;
  /** Buys a part if affordable; returns whether it succeeded. */
  buyPart: (partId: string) => boolean;
  resetProgress: () => void;
}

const initial = {
  ...STARTING_PROFILE,
  ownedPartIds: STARTER_PART_IDS,
  lastResult: null as MissionResult | null,
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      ...initial,
      addXp: (amount) => set((s) => ({ xp: Math.max(0, s.xp + amount) })),
      addCash: (amount) => set((s) => ({ cash: Math.max(0, s.cash + amount) })),
      recordResult: (result) =>
        set((s) => ({
          xp: s.xp + result.xpGained,
          cash: s.cash + result.cashGained,
          lastResult: result,
        })),
      buyPart: (partId) => {
        const part = PARTS.find((p) => p.id === partId);
        const s = get();
        if (!part || s.ownedPartIds.includes(partId) || s.cash < part.cost) return false;
        set({ cash: s.cash - part.cost, ownedPartIds: [...s.ownedPartIds, partId] });
        return true;
      },
      resetProgress: () => set({ ...initial }),
    }),
    {
      name: "og-profile",
      version: 1,
      // Rehydrated by <StoreHydrator /> after mount so SSR and first client render match.
      skipHydration: true,
    },
  ),
);
