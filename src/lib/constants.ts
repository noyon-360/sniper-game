/**
 * Tunable game constants. Everything numeric that designers may want to tweak
 * lives here or in `src/game/data` — never inline in engine code.
 * Values come from docs/MVP_PROMPT.md §6 and are filled in per milestone.
 */

/** Target distance band for the MVP scene, in metres (§6.1). */
export const TARGET_RANGE_M: readonly [number, number] = [200, 450];

/** Mission duration in seconds (§6.1). */
export const MISSION_TIME_LIMIT_S = 300;

/** Rounds per mission (§6.9). */
export const AMMO_PER_MISSION = 5;

/** Ballistics fixed timestep in seconds (§6.4). */
export const BALLISTICS_DT_S = 1 / 240;

/** Base vertical field of view; scoped FOV = BASE_FOV_DEG / zoom (§6.3). */
export const BASE_FOV_DEG = 60;

/** Number of wheel stops between a scope's min and max magnification. */
export const ZOOM_STEPS = 5;

/** Look sensitivity in radians per pixel at 1x (divided by zoom). */
export const LOOK_SENSITIVITY = 0.0035;

/** Look limits around the starting direction (§6.1). */
export const YAW_LIMIT_DEG = 60;
export const PITCH_MIN_DEG = -10;
export const PITCH_MAX_DEG = 15;
