import type { Operator } from "./types";

export const OPERATORS: readonly Operator[] = [
  {
    id: "frost",
    codename: "Frost",
    name: 'Erik "Frost" Lahti',
    tag: "The Hunter",
    description: "Quiet cold-weather specialist. Bonus stealth and cold resistance.",
    background:
      "A farmer and hunter from the north. Patient, quiet and at home in deep snow. Inspired by the discipline of cold-weather marksmen, this operator rewards slow, careful play.",
    locked: false,
    attributes: { steadiness: 82, stamina: 74, stealth: 90, focus: 68, calculation: 55 },
    passive: {
      name: "Cold Blood",
      description: "No breath vapour, +15% steadiness in snow and cold areas.",
      coldSteadinessBonus: 0.15,
    },
    perks: ["Cold Blood", "Footprint masking", "Snow camo +10%"],
  },
  {
    id: "mira",
    codename: "Scholar",
    name: "Mira Volkova",
    tag: "The Scholar",
    description: "Fast with wind and range calculations. Fragile under stress.",
    background:
      "A former surveyor who reads terrain like a map. Her numbers are rarely wrong, but her pulse climbs quickly when things go sideways.",
    locked: true,
    attributes: { steadiness: 60, stamina: 58, stealth: 64, focus: 80, calculation: 94 },
    passive: { name: "Quick Math", description: "Wind and range readouts are more precise." },
    perks: ["Quick math", "Range memory"],
  },
  {
    id: "cole",
    codename: "Instructor",
    name: "Sgt. Cole Mercer",
    tag: "The Instructor",
    description: "Excellent spotter synergy and recon bonuses.",
    background:
      "A veteran instructor who has trained more spotters than he can count. Calm voice, sharp eyes, slow knees.",
    locked: true,
    attributes: { steadiness: 76, stamina: 62, stealth: 58, focus: 84, calculation: 72 },
    passive: { name: "Overwatch", description: "Spotter hints arrive earlier." },
    perks: ["Overwatch", "Field notes"],
  },
  {
    id: "aiyana",
    codename: "Scout",
    name: "Aiyana Reed",
    tag: "The Scout",
    description: "Fast and silent mover. Lower damage, higher survival.",
    background:
      "A trail runner and tracker who prefers to never be seen at all. She trades raw power for the chance to walk away clean.",
    locked: true,
    attributes: { steadiness: 64, stamina: 92, stealth: 88, focus: 70, calculation: 60 },
    passive: { name: "Light Step", description: "Detection decays faster." },
    perks: ["Light step", "Quick reposition"],
  },
];

export const DEFAULT_OPERATOR_ID = "frost";

export function getOperator(id: string): Operator {
  return OPERATORS.find((o) => o.id === id) ?? OPERATORS[0];
}
