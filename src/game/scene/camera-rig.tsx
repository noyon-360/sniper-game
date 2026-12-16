"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { PerspectiveCamera } from "three";
import { currentZoom, useMissionStore } from "@/game/store/mission-store";
import { applyLook, fovForZoom, type LookAngles, type LookLimits } from "@/game/systems/scope";
import { LOOK_SENSITIVITY, PITCH_MAX_DEG, PITCH_MIN_DEG, YAW_LIMIT_DEG } from "@/lib/constants";

const DEG = Math.PI / 180;
/** Accumulated wheel delta needed for one zoom stop (smooths trackpads). */
const WHEEL_STEP = 60;

export interface CameraRigProps {
  eye: readonly [number, number, number];
  /** Initial aim point; look limits are centred on this direction. */
  target: readonly [number, number, number];
}

/**
 * First-person scope camera. Mouse look while pointer-locked, wheel zoom.
 * Angles live in a ref and are applied in useFrame — no React state per frame.
 */
export function CameraRig({ eye, target }: CameraRigProps) {
  const { initial, limits } = useMemo(() => {
    const dx = target[0] - eye[0];
    const dy = target[1] - eye[1];
    const dz = target[2] - eye[2];
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    const l: LookLimits = {
      yawCenter: yaw,
      yawRange: YAW_LIMIT_DEG * DEG,
      pitchMin: PITCH_MIN_DEG * DEG,
      pitchMax: PITCH_MAX_DEG * DEG,
    };
    return { initial: { yaw, pitch } as LookAngles, limits: l };
  }, [eye, target]);

  const angles = useRef<LookAngles>(initial);

  useEffect(() => {
    angles.current = initial;
  }, [initial]);

  useEffect(() => {
    const { setPointerLocked, stepZoom } = useMissionStore.getState();
    let wheelAcc = 0;

    const onLockChange = () => setPointerLocked(document.pointerLockElement !== null);
    const onMove = (e: MouseEvent) => {
      if (!document.pointerLockElement) return;
      const zoom = currentZoom(useMissionStore.getState());
      angles.current = applyLook(
        angles.current,
        e.movementX,
        e.movementY,
        LOOK_SENSITIVITY,
        zoom,
        limits,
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
  }, [limits]);

  useFrame((state, delta) => {
    // The camera is reached through the frame state (not a hook value) because
    // it is mutated every frame.
    const camera = state.camera as PerspectiveCamera;
    camera.position.set(eye[0], eye[1], eye[2]);
    camera.rotation.set(angles.current.pitch, angles.current.yaw, 0, "YXZ");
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
