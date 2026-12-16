import { TARGET_RANGE_M } from "@/lib/constants";
import type { Area, AreaId, MapLayout } from "./types";

/** Terrain preview from Figma "Area Intel" (6:210), 360×250. */
const FROZEN_FOREST_PREVIEW: MapLayout = {
  width: 360,
  height: 250,
  zones: [
    { x: 10, y: 20, w: 120, h: 90, kind: "forest", opacity: 0.25 },
    { x: 150, y: 10, w: 90, h: 60, kind: "forest", opacity: 0.18 },
    { x: 240, y: 70, w: 110, h: 110, kind: "forest", opacity: 0.3 },
    { x: 20, y: 140, w: 150, h: 90, kind: "water", opacity: 0.18 },
    { x: 200, y: 190, w: 140, h: 50, kind: "rock", opacity: 0.6 },
    { x: 90, y: 80, w: 60, h: 40, kind: "forest", opacity: 0.4 },
  ],
  player: { x: 47, y: 207, r: 7 },
  targetZone: { x: 310, y: 60, r: 19 },
};

const LOCKED_CONDITIONS = {
  windStrength: 0.5,
  visibility: 0.5,
  coldEffect: 0.2,
  enemyAlertness: 0.5,
};

function lockedArea(id: AreaId, name: string, tag: string, description: string): Area {
  return {
    id,
    name,
    tag,
    description,
    locked: true,
    conditions: LOCKED_CONDITIONS,
    weatherChips: [],
    allowedTimes: [],
    baseWindMps: 0,
    temperatureC: 0,
    intel: [],
    previewMap: FROZEN_FOREST_PREVIEW,
  };
}

export const AREAS: readonly Area[] = [
  {
    id: "frozen-forest",
    name: "Frozen Forest",
    tag: "Cold · Snow",
    description: "Dense pine, low sun, visible breath. Wind funnels between hills.",
    locked: false,
    conditions: { windStrength: 0.55, visibility: 0.4, coldEffect: 0.8, enemyAlertness: 0.5 },
    weatherChips: ["Light snow", "Wind 6 m/s", "Fog low"],
    allowedTimes: ["dawn", "noon"],
    baseWindMps: 6,
    temperatureC: -8,
    humidityPct: 82,
    intel: [
      `Effective range band: ${TARGET_RANGE_M[0]}–${TARGET_RANGE_M[1]} m`,
      "Wind gusts channel through the north valley",
      "Fresh footprints show up clearly on snow",
      "Best time to move: dawn, before the fog lifts",
    ],
    previewMap: FROZEN_FOREST_PREVIEW,
  },
  lockedArea(
    "desert-ridge",
    "Desert Ridge",
    "Hot · Dry",
    "Long sightlines, mirage heat shimmer, thin air.",
  ),
  lockedArea(
    "ruined-city",
    "Ruined City",
    "Urban",
    "Windows, rooftops and civilians. Short to medium range.",
  ),
  lockedArea(
    "jungle-valley",
    "Jungle Valley",
    "Humid",
    "Heavy rain and canopy. Low visibility, close threats.",
  ),
  lockedArea(
    "harbor-cliffs",
    "Harbor Cliffs",
    "Coastal",
    "Gusty sea wind, fog banks, strong crosswinds.",
  ),
  lockedArea(
    "alpine-pass",
    "Alpine Pass",
    "Mountain",
    "High altitude, thin air, fast weather changes.",
  ),
];

export const DEFAULT_AREA_ID: AreaId = "frozen-forest";

export function getArea(id: AreaId): Area {
  return AREAS.find((a) => a.id === id) ?? AREAS[0];
}
