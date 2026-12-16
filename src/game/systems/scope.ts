import { BASE_FOV_DEG, ZOOM_STEPS } from "@/lib/constants";

/** Discrete zoom stops between the scope's min and max magnification. */
export function zoomSteps(levels: readonly number[] | undefined): number[] {
  if (!levels || levels.length === 0) return [1];
  const min = Math.min(...levels);
  const max = Math.max(...levels);
  if (max === min) return [min];
  return Array.from(
    { length: ZOOM_STEPS },
    (_, i) => +(min + ((max - min) * i) / (ZOOM_STEPS - 1)).toFixed(2),
  );
}

/** Vertical FOV in degrees for a magnification (MVP_PROMPT §6.3: 60 / zoom). */
export function fovForZoom(zoom: number): number {
  return BASE_FOV_DEG / Math.max(1, zoom);
}

/** Moves one zoom stop in `direction` (+1 zoom in, −1 zoom out), clamped. */
export function stepZoomIndex(index: number, direction: 1 | -1, stepCount: number): number {
  return Math.min(stepCount - 1, Math.max(0, index + direction));
}

export interface LookAngles {
  yaw: number;
  pitch: number;
}

export interface LookLimits {
  yawCenter: number;
  yawRange: number;
  pitchMin: number;
  pitchMax: number;
}

/**
 * Applies a mouse delta (pixels) to look angles (radians). Sensitivity is
 * divided by zoom so aiming stays controllable at high magnification.
 */
export function applyLook(
  angles: LookAngles,
  dx: number,
  dy: number,
  sensitivity: number,
  zoom: number,
  limits: LookLimits,
): LookAngles {
  const k = sensitivity / Math.max(1, zoom);
  const yaw = Math.min(
    limits.yawCenter + limits.yawRange,
    Math.max(limits.yawCenter - limits.yawRange, angles.yaw - dx * k),
  );
  const pitch = Math.min(limits.pitchMax, Math.max(limits.pitchMin, angles.pitch - dy * k));
  return { yaw, pitch };
}

/** Yaw/pitch that point the camera (looking down −Z at rest) from `eye` toward `target`. */
export function aimAnglesTo(
  eye: readonly [number, number, number],
  target: readonly [number, number, number],
): LookAngles {
  const dx = target[0] - eye[0];
  const dy = target[1] - eye[1];
  const dz = target[2] - eye[2];
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
}

/** Unit forward vector for YXZ yaw/pitch (inverse of aimAnglesTo). */
export function forwardFromAngles(a: LookAngles): [number, number, number] {
  const c = Math.cos(a.pitch);
  return [-Math.sin(a.yaw) * c, Math.sin(a.pitch), -Math.cos(a.yaw) * c];
}
