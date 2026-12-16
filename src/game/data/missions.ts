import { MISSION_TIME_LIMIT_S, TARGET_RANGE_M } from "@/lib/constants";
import type { Mission } from "./types";

export const MISSIONS: readonly Mission[] = [
  {
    id: "white-silence",
    name: "Operation White Silence",
    areaId: "frozen-forest",
    type: "Elimination",
    brief:
      "A courier will cross the valley road at dawn, hidden in a crowd of travellers. Hold the ridge, find the right person, take one clean shot and leave before the patrol arrives.",
    objectives: [
      { id: "primary", kind: "primary", text: "Identify and eliminate the courier" },
      { id: "secondary", kind: "secondary", text: "Mark the target before you fire" },
      { id: "bonus", kind: "bonus", text: "Complete the mission undetected (+300 XP)" },
    ],
    timeLimitSec: MISSION_TIME_LIMIT_S,
    crowdSize: 40,
    rangeMeters: TARGET_RANGE_M,
    reward: { xp: 500, cash: 1200, skillPoints: 1 },
    risks: [
      { label: "Detection risk", value: 50, display: "Medium" },
      { label: "Extraction risk", value: 75, display: "High" },
      { label: "Ammo pressure", value: 25, display: "Low" },
    ],
    spotterNotes: [
      "The crowd moves in loops around the clearing — be patient.",
      "Crosswind picks up near the treeline. Add a small hold-off.",
      "Muzzle flash is visible from the south ridge at dawn.",
    ],
    threats: ["2 patrols", "1 counter-sniper", "40 travellers"],
    /** Figma "Map" (7:360), 432×300. */
    tacticalMap: {
      width: 432,
      height: 300,
      zones: [
        { x: 10, y: 20, w: 130, h: 100, kind: "forest", opacity: 0.25 },
        { x: 170, y: 10, w: 100, h: 70, kind: "forest", opacity: 0.18 },
        { x: 290, y: 60, w: 120, h: 120, kind: "forest", opacity: 0.3 },
        { x: 20, y: 170, w: 170, h: 100, kind: "water", opacity: 0.18 },
        { x: 230, y: 220, w: 170, h: 60, kind: "rock", opacity: 0.6 },
      ],
      road: { y: 148, h: 16 },
      player: { x: 68, y: 68, r: 8 },
      targetZone: { x: 352, y: 152, r: 21 },
    },
    minimap: {
      width: 200,
      height: 170,
      zones: [
        { x: 10, y: 10, w: 80, h: 70, kind: "forest", opacity: 0.25 },
        { x: 110, y: 60, w: 80, h: 90, kind: "forest", opacity: 0.25 },
      ],
      road: { y: 100, h: 10 },
      player: { x: 35, y: 41, r: 5 },
      targetZone: { x: 160, y: 104, r: 10 },
    },
  },
];

export const DEFAULT_MISSION_ID = "white-silence";

export function getMission(id: string): Mission {
  return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];
}

/** Main menu daily challenge (static in the MVP). */
export const DAILY_CHALLENGE = "Complete a mission with zero detection — +500 XP";
