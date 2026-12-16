import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_AREA_ID } from "@/game/data/areas";
import { DEFAULT_MISSION_ID } from "@/game/data/missions";
import { DEFAULT_OPERATOR_ID } from "@/game/data/operators";
import type { AreaId, TimeOfDay } from "@/game/data/types";

/** What the player picked in the mission setup flow. */
export interface SelectionState {
  areaId: AreaId;
  timeOfDay: TimeOfDay;
  operatorId: string;
  missionId: string;
  setArea: (areaId: AreaId) => void;
  setTimeOfDay: (timeOfDay: TimeOfDay) => void;
  setOperator: (operatorId: string) => void;
}

export const useSelectionStore = create<SelectionState>()(
  persist(
    (set) => ({
      areaId: DEFAULT_AREA_ID,
      timeOfDay: "dawn",
      operatorId: DEFAULT_OPERATOR_ID,
      missionId: DEFAULT_MISSION_ID,
      setArea: (areaId) => set({ areaId }),
      setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
      setOperator: (operatorId) => set({ operatorId }),
    }),
    { name: "og-selection", version: 1, skipHydration: true },
  ),
);
