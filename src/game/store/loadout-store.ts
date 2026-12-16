import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_PARTS } from "@/game/data/parts";
import { DEFAULT_TOOL_IDS } from "@/game/data/tools";
import type { PartSlot } from "@/game/data/types";

/** Equipped rifle parts and tools. Unlock checks happen in the UI via `isPartUnlocked`. */
export interface LoadoutState {
  parts: Record<PartSlot, string>;
  tools: string[];
  setPart: (slot: PartSlot, partId: string) => void;
  toggleTool: (toolId: string) => void;
}

export const useLoadoutStore = create<LoadoutState>()(
  persist(
    (set) => ({
      parts: { ...DEFAULT_PARTS },
      tools: [...DEFAULT_TOOL_IDS],
      setPart: (slot, partId) => set((s) => ({ parts: { ...s.parts, [slot]: partId } })),
      toggleTool: (toolId) =>
        set((s) => ({
          tools: s.tools.includes(toolId)
            ? s.tools.filter((t) => t !== toolId)
            : [...s.tools, toolId],
        })),
    }),
    { name: "og-loadout", version: 1, skipHydration: true },
  ),
);
