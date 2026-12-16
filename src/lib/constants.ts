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

/* Ballistics (MVP_PROMPT §6.4) — game-tuned, not a real-world calculator. */
export const GRAVITY_MPS2 = 9.81;
export const MUZZLE_VELOCITY_MPS = 850;
/** Drag coefficient k in a = −k·|v_rel|·v_rel. */
export const BASE_DRAG = 0.0004;
/**
 * Gameplay multiplier on the wind felt by the bullet. Pure drag "lag" drift is
 * only ~10 cm at 300 m in a 6 m/s wind; ×3 makes reading the wind matter.
 */
export const WIND_GAIN = 3;
export const MAX_SHOT_RANGE_M = 1500;
export const MAX_SHOT_TIME_S = 4;
/** Bolt-action cycle between shots. */
export const BOLT_CYCLE_S = 1.2;
/** 1σ shot dispersion at accuracy 0 (scales down linearly to 0 at accuracy 100). */
export const DISPERSION_RAD_MAX = 0.0008;

/* Human factors (MVP_PROMPT §6.6). */
/** Peak reticle sway at stability 0, radians. */
export const SWAY_AMP_RAD = 0.004;
/** Peak heartbeat kick, radians. */
export const HEARTBEAT_AMP_RAD = 0.0004;
export const BREATH_HOLD_BASE_S = 5;
/** Time to refill an empty breath bar. */
export const BREATH_RECHARGE_S = 8;
/** Extra-shaky period after the breath bar runs out. */
export const BREATH_PENALTY_S = 2;
export const HOLD_SWAY_MUL = 0.15;
export const PENALTY_SWAY_MUL = 2;
export const RECOIL_RAD = 0.012;

/** HUD refresh rate for fast-changing values (≤ 15 Hz per MVP_PROMPT §7). */
export const HUD_HZ = 15;

/* Detection (MVP_PROMPT §6.9), in percent. */
export const DETECTION_SHOT = 20;
export const DETECTION_SHOT_SUPPRESSED = 8;
/** Per second while zoomed ≥ 8x with sun glint. Nominal for a glint-0.4 scope. */
export const DETECTION_GLINT_PER_S = 0.3;
export const DETECTION_GLINT_MIN_ZOOM = 8;
export const DETECTION_WRONG_MARK = 5;
export const DETECTION_DECAY_PER_S = 0.5;
/** Decay starts this long after the last detection gain. */
export const DETECTION_DECAY_DELAY_S = 3;
