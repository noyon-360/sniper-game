"use client";

import { useEffect } from "react";
import { useLoadoutStore } from "./loadout-store";
import { useProfileStore } from "./profile-store";
import { useSelectionStore } from "./selection-store";

/**
 * Loads persisted stores from localStorage after the first client render.
 * The server has no localStorage, so hydrating any earlier would make the
 * first client render differ from the server HTML (hydration warning).
 */
export function StoreHydrator() {
  useEffect(() => {
    void useProfileStore.persist.rehydrate();
    void useSelectionStore.persist.rehydrate();
    void useLoadoutStore.persist.rehydrate();
  }, []);
  return null;
}
