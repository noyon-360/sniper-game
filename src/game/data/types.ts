/**
 * Content types. Based on docs/MVP_PROMPT.md §5; fields marked "UI" were added
 * because the Figma screens display them.
 */

export type AreaId =
  | "frozen-forest"
  | "desert-ridge"
  | "ruined-city"
  | "jungle-valley"
  | "harbor-cliffs"
  | "alpine-pass";

export type TimeOfDay = "dawn" | "noon" | "night";

/** Schematic map drawn in a fixed coordinate space (see TacticalMap). */
export interface MapLayout {
  width: number;
  height: number;
  zones: {
    x: number;
    y: number;
    w: number;
    h: number;
    kind: "forest" | "water" | "rock";
    opacity: number;
  }[];
  /** Horizontal road band. */
  road?: { y: number; h: number };
  player: { x: number; y: number; r: number };
  targetZone: { x: number; y: number; r: number };
}

export interface Area {
  id: AreaId;
  name: string;
  tag: string;
  description: string;
  locked: boolean;
  conditions: {
    windStrength: number;
    visibility: number;
    coldEffect: number;
    enemyAlertness: number;
  }; // 0..1
  weatherChips: string[];
  allowedTimes: TimeOfDay[];
  /** UI: base wind speed shown in briefing, m/s. */
  baseWindMps: number;
  /** UI: forecast temperature, °C. */
  temperatureC: number;
  /** UI: relative humidity shown on the HUD Conditions card. */
  humidityPct?: number;
  /** UI: "Area intel" bullet points. */
  intel: string[];
  /** UI: terrain preview on the area screen. */
  previewMap: MapLayout;
}

export interface OperatorAttributes {
  steadiness: number;
  stamina: number;
  stealth: number;
  focus: number;
  calculation: number;
} // 0..100

export interface Operator {
  id: string;
  codename: string;
  name: string;
  /** UI: archetype shown as the card tag, e.g. "The Hunter". */
  tag: string;
  description: string;
  /** UI: longer biography in the Background panel. */
  background: string;
  locked: boolean;
  attributes: OperatorAttributes;
  passive: {
    name: string;
    description: string;
    /** Steadiness multiplier bonus in cold areas (coldEffect ≥ 0.5), e.g. 0.15 = +15%. */
    coldSteadinessBonus?: number;
  };
  perks: string[];
}

export type PartSlot =
  "body" | "barrel" | "scope" | "muzzle" | "stock" | "bipod" | "trigger" | "ammo";

/** Additive stat-point modifiers. Parts are abstract stat bundles (CLAUDE.md §8). */
export interface StatMods {
  damage?: number;
  accuracy?: number;
  range?: number;
  stability?: number;
  noise?: number;
  weight?: number;
  zoomLevels?: number[]; // scope only, e.g. [4, 8]
  glint?: number; // scope: 0..1, affects detection
  muzzleVelocityMul?: number;
  dragMul?: number;
  windSensitivityMul?: number;
  /** Muzzle device that suppresses the shot (quieter report, lower detection). */
  suppressed?: boolean;
}

export interface Part {
  id: string;
  slot: PartSlot;
  name: string;
  tag: string;
  description: string;
  cost: number;
  unlockLevel: number;
  mods: StatMods;
  /** UI: dim this slot on the rifle schematic (e.g. "no bipod", iron sights). */
  hiddenInSchematic?: boolean;
}

export interface Loadout {
  operatorId: string;
  parts: Record<PartSlot, string>;
  tools: string[];
}

export interface RifleStats {
  damage: number;
  accuracy: number;
  range: number;
  stability: number;
  noise: number;
  weight: number;
}

export type RifleStatKey = keyof RifleStats;

export interface Tool {
  id: string;
  name: string;
  description: string;
  /** Multiplier on detection gains while equipped (e.g. 0.7 = 30% slower). */
  detectionMul?: number;
}

export interface Mission {
  id: string;
  name: string;
  areaId: AreaId;
  brief: string;
  objectives: { id: string; kind: "primary" | "secondary" | "bonus"; text: string }[];
  timeLimitSec: number;
  crowdSize: number;
  rangeMeters: readonly [number, number];
  reward: { xp: number; cash: number; skillPoints: number };
  /** UI: mission type chip, e.g. "Elimination". */
  type: string;
  /** UI: briefing intel. `value` is 0..100 for the StatBar. */
  risks: { label: string; value: number; display: string }[];
  spotterNotes: string[];
  threats: string[];
  tacticalMap: MapLayout;
  /** UI: HUD minimap (Figma 8:302, 200×170). */
  minimap: MapLayout;
}

export interface Rank {
  minLevel: number;
  title: string;
}

export interface SkillBranch {
  id: string;
  name: string;
  tiers: number;
}

export type SkillNodeState = "on" | "available" | "locked";

/** Outcome of a mission as shown on the results screen. Real data arrives in M7. */
export interface MissionResult {
  missionId: string;
  success: boolean;
  tags: string[];
  summary: string;
  performance: { label: string; value: string }[];
  replay: {
    /** Path points: x is 0..1 along the range, y is height above the line of sight in metres. */
    path: { x: number; y: number }[];
    flightTimeS: number;
    windDriftMil: number;
    dropMil: number;
  };
  xpGained: number;
  cashGained: number;
  levelBefore: number;
  levelAfter: number;
  skillPointsGained: number;
  unlocks: string[];
  skillTree: Record<string, SkillNodeState[]>;
}
