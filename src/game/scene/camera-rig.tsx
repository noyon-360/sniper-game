"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import type { PerspectiveCamera } from "three";
import { currentZoom, useMissionStore } from "@/game/store/mission-store";
import { useSettingsStore } from "@/game/store/settings-store";
import { setLook, viewAngles, type MissionSim } from "@/game/systems/mission-sim";
import { applyLook, fovForZoom, type LookLimits } from "@/game/systems/scope";
import { LOOK_SENSITIVITY } from "@/lib/constants";

/** Accumulated wheel delta needed for one zoom stop (smooths trackpads). */
const WHEEL_STEP = 60;

export interface CameraRigProps {
  simRef: RefObject<MissionSim>;
  eye: readonly [number, number, number];
  limits: LookLimits;
}

/**
 * First-person scope camera. Mouse look while pointer-locked, wheel zoom.
 * Look, sway and recoil come from the sim ref and are applied in useFrame —
 * no React state per frame.
 */
export function CameraRig({ simRef, eye, limits }: CameraRigProps) {
  // Reduced motion: keep the recoil kick small.
  const recoilScale = useRef(1);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => (recoilScale.current = mq.matches ? 0.3 : 1);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const { setPointerLocked, stepZoom } = useMissionStore.getState();
    let wheelAcc = 0;

    const onLockChange = () => setPointerLocked(document.pointerLockElement !== null);
    const onMove = (e: MouseEvent) => {
      if (!document.pointerLockElement) return;
      const sim = simRef.current;
      const zoom = currentZoom(useMissionStore.getState());
      setLook(
        sim,
        applyLook(
          sim.look,
          e.movementX,
          e.movementY,
          LOOK_SENSITIVITY * useSettingsStore.getState().sensitivity,
          zoom,
          limits,
        ),
      );
    };
    const onWheel = (e: WheelEvent) => {
      if (!document.pointerLockElement) return;
      e.preventDefault();
      wheelAcc += e.deltaY;
      while (Math.abs(wheelAcc) >= WHEEL_STEP) {
        stepZoom(wheelAcc < 0 ? 1 : -1);
        wheelAcc -= Math.sign(wheelAcc) * WHEEL_STEP;
      }
    };

    document.addEventListener("pointerlockchange", onLockChange);
    document.addEventListener("mousemove", onMove);
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      document.removeEventListener("pointerlockchange", onLockChange);
      document.removeEventListener("mousemove", onMove);
      window.removeEventListener("wheel", onWheel);
    };
  }, [limits, simRef]);

  useFrame((state, delta) => {
    // The camera is reached through the frame state (not a hook value) because
    // it is mutated every frame.
    const camera = state.camera as PerspectiveCamera;
    const sim = simRef.current;
    const view = viewAngles(sim);
    camera.position.set(eye[0], eye[1], eye[2]);
    camera.rotation.set(view.pitch + sim.recoil * recoilScale.current, view.yaw, 0, "YXZ");
    const targetFov = fovForZoom(currentZoom(useMissionStore.getState()));
    const diff = targetFov - camera.fov;
    if (Math.abs(diff) > 1e-3) {
      // Ease the zoom so wheel steps feel like turning a magnification ring.
      camera.fov += diff * Math.min(1, delta * 12);
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
