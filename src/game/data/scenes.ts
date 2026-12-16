import type { AreaId, TimeOfDay } from "./types";

/**
 * 3D scene layouts and lighting, per area. World units are metres.
 * +X is right, +Y up, the sniper looks down −Z toward the target clearing.
 *
 * Colours here are 3D material/light colours, not UI tokens: the scene has its
 * own cold palette (CLAUDE.md token rule applies to UI components).
 */

export interface TerrainConfig {
  seed: number;
  size: number;
  segments: number;
  /** Centre of the terrain mesh (x, z). */
  center: readonly [number, number];
  hillAmplitude: number;
  /** Raised ridge the sniper lies on. */
  ridge: { x: number; z: number; height: number; radius: number };
  /** Flattened target clearing. */
  clearing: { x: number; z: number; radius: number; blend: number };
  /** Lowered valley between ridge and clearing so the line of sight is clear. */
  valley: { width: number; depth: number; zStart: number; zEnd: number };
}

export interface SceneLayout {
  terrain: TerrainConfig;
  /** Eye height above the ridge surface (prone). */
  eyeHeight: number;
  /** Road runs along X through the clearing. */
  road: { z: number; width: number; halfLength: number };
  cabins: { x: number; z: number; rotation: number; w: number; d: number; h: number }[];
  well: { x: number; z: number };
  trees: {
    count: number;
    /** Scatter bounds (x min/max, z min/max). */
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
    /** Keep trees off the open ground around the clearing centre. */
    clearingMargin: number;
    roadMargin: number;
    /** Extra hand-placed trees near the clearing for cover. */
    accents: { x: number; z: number; scale: number }[];
  };
  snow: { count: number; box: { x: number; y: number; z: number } };
}

export interface LightingPreset {
  skyTop: string;
  skyHorizon: string;
  skyBottom: string;
  fogColor: string;
  /** FogExp2 density. Dawn is denser. */
  fogDensity: number;
  /** HUD Conditions card label. */
  fogLabel: string;
  /** Sun glints off scope glass (MVP_PROMPT §6.9: none in dawn fog). */
  scopeGlint: boolean;
  sunColor: string;
  sunIntensity: number;
  /** Sun elevation and azimuth in degrees (azimuth 0 = from −Z, 90 = from +X). */
  sunElevation: number;
  sunAzimuth: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  snowColor: string;
  terrainLow: string;
  terrainHigh: string;
}

const FROZEN_FOREST: SceneLayout = {
  terrain: {
    seed: 7,
    size: 2600,
    segments: 260,
    center: [0, -600],
    hillAmplitude: 22,
    ridge: { x: 0, z: 0, height: 34, radius: 70 },
    clearing: { x: 0, z: -330, radius: 75, blend: 70 },
    valley: { width: 110, depth: 18, zStart: -40, zEnd: -270 },
  },
  eyeHeight: 0.9,
  road: { z: -330, width: 6, halfLength: 900 },
  cabins: [
    { x: -42, z: -308, rotation: 0.2, w: 8, d: 6, h: 3.4 },
    { x: 38, z: -356, rotation: -0.35, w: 9, d: 7, h: 3.6 },
    { x: 58, z: -300, rotation: 0.6, w: 6, d: 5, h: 3 },
    { x: -30, z: -372, rotation: -0.1, w: 7, d: 6, h: 3.2 },
  ],
  well: { x: 8, z: -322 },
  trees: {
    count: 420,
    bounds: { minX: -900, maxX: 900, minZ: -1500, maxZ: -60 },
    clearingMargin: 105,
    roadMargin: 10,
    accents: [
      { x: -88, z: -290, scale: 1.1 },
      { x: -95, z: -350, scale: 0.9 },
      { x: 92, z: -320, scale: 1.2 },
      { x: 80, z: -380, scale: 1 },
      { x: -60, z: -405, scale: 1.15 },
      { x: 20, z: -415, scale: 0.95 },
    ],
  },
  snow: { count: 2500, box: { x: 260, y: 70, z: 260 } },
};

export const SCENE_LAYOUTS: Partial<Record<AreaId, SceneLayout>> = {
  "frozen-forest": FROZEN_FOREST,
};

export function getSceneLayout(areaId: AreaId): SceneLayout {
  return SCENE_LAYOUTS[areaId] ?? FROZEN_FOREST;
}

export const LIGHTING: Record<Exclude<TimeOfDay, "night">, LightingPreset> = {
  dawn: {
    skyTop: "#41536a",
    skyHorizon: "#c7b9ab",
    skyBottom: "#aab3b8",
    fogColor: "#b3b6b5",
    fogDensity: 0.0012,
    fogLabel: "Light fog",
    scopeGlint: false,
    sunColor: "#ffcf9e",
    sunIntensity: 1.3,
    sunElevation: 7,
    sunAzimuth: 70,
    hemiSky: "#9fb2c6",
    hemiGround: "#d9dfe3",
    hemiIntensity: 0.75,
    snowColor: "#f2f4f5",
    terrainLow: "#c4ccd3",
    terrainHigh: "#eef1f3",
  },
  noon: {
    skyTop: "#6688a8",
    skyHorizon: "#d3dde5",
    skyBottom: "#c9d3da",
    fogColor: "#cdd7de",
    fogDensity: 0.0008,
    fogLabel: "Clear",
    scopeGlint: true,
    sunColor: "#ffffff",
    sunIntensity: 2.1,
    sunElevation: 42,
    sunAzimuth: 30,
    hemiSky: "#b7c9da",
    hemiGround: "#eef2f4",
    hemiIntensity: 0.9,
    snowColor: "#ffffff",
    terrainLow: "#d5dce2",
    terrainHigh: "#f7f9fa",
  },
};

/** Night isn't playable in the MVP; fall back to dawn if it ever reaches the scene. */
export function getLighting(time: TimeOfDay): LightingPreset {
  return time === "noon" ? LIGHTING.noon : LIGHTING.dawn;
}

/** Shared 3D material colours (props, trees). */
export const SCENE_COLORS = {
  pine: "#26392f",
  trunk: "#3d3028",
  cabinWall: "#5b4838",
  cabinRoof: "#dfe5e9",
  stone: "#7d8489",
  road: "#9aa2a6",
  tracer: "#ffd38a",
  impactPuff: "#eef2f4",
  impactMark: "#6f767b",
  debugPath: "#ff5a5f",
} as const;
