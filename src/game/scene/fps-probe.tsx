"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { useMissionStore } from "@/game/store/mission-store";

/** Samples frame rate twice a second into the mission store (debug readout). */
export function FpsProbe() {
  const acc = useRef({ frames: 0, time: 0 });
  useFrame((_, delta) => {
    acc.current.frames++;
    acc.current.time += delta;
    if (acc.current.time >= 0.5) {
      useMissionStore.getState().setFps(Math.round(acc.current.frames / acc.current.time));
      acc.current = { frames: 0, time: 0 };
    }
  });
  return null;
}
