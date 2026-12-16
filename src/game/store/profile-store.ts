import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_PARTS, PARTS } from "@/game/data/parts";
import { STARTING_PROFILE } from "@/game/data/progression";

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
  addXp: (amount: number) => void;
  addCash: (amount: number) => void;
  resetProgress: () => void;
}

const initial = { ...STARTING_PROFILE, ownedPartIds: STARTER_PART_IDS };

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      ...initial,
      addXp: (amount) => set((s) => ({ xp: Math.max(0, s.xp + amount) })),
      addCash: (amount) => set((s) => ({ cash: Math.max(0, s.cash + amount) })),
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
