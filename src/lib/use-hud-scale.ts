import { useSyncExternalStore } from "react";

/** HUD is laid out on Figma's 1440×900 frame and scaled to fit the viewport. */
export const HUD_FRAME = { width: 1440, height: 900 } as const;

const subscribe = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};
const snapshot = () =>
  Math.min(window.innerWidth / HUD_FRAME.width, window.innerHeight / HUD_FRAME.height);

export function useHudScale(): number {
  return useSyncExternalStore(subscribe, snapshot, () => 1);
}
