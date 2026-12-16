import type { Part, PartSlot } from "./types";

/** Display order and labels for the loadout slot list (Figma 7:130). */
export const PART_SLOTS: readonly { slot: PartSlot; label: string }[] = [
  { slot: "body", label: "Rifle body" },
  { slot: "barrel", label: "Barrel" },
  { slot: "scope", label: "Scope" },
  { slot: "muzzle", label: "Muzzle" },
  { slot: "stock", label: "Stock" },
  { slot: "bipod", label: "Bipod" },
  { slot: "trigger", label: "Trigger" },
  { slot: "ammo", label: "Ammo" },
];

/**
 * MVP parts (MVP_PROMPT §5). Values for body/barrel/trigger/8x are tuned so the
 * default loadout's damage/accuracy/range match the Figma stats panel.
 */
export const PARTS: readonly Part[] = [
  {
    id: "body-m28",
    slot: "body",
    name: "Bolt-action M-28",
    tag: "Bolt",
    description: "Reliable bolt-action frame. The base every build starts from.",
    cost: 0,
    unlockLevel: 1,
    mods: { damage: 2 },
  },
  {
    id: "barrel-standard",
    slot: "barrel",
    name: "Standard barrel",
    tag: "Standard",
    description: "Balanced length and weight.",
    cost: 0,
    unlockLevel: 1,
    mods: { accuracy: 4 },
  },
  {
    id: "scope-iron",
    slot: "scope",
    name: "Iron sights",
    tag: "Iron",
    description: "Lowest profile. No glint. Short effective range.",
    cost: 0,
    unlockLevel: 1,
    mods: { range: -10, zoomLevels: [1, 2], glint: 0 },
    hiddenInSchematic: true,
  },
  {
    id: "scope-8x",
    slot: "scope",
    name: "8x Variable",
    tag: "8x",
    description: "Balanced zoom and field of view. Moderate glint.",
    cost: 1200,
    unlockLevel: 1,
    mods: { range: 7, zoomLevels: [4, 8], glint: 0.4 },
  },
  {
    id: "scope-12x",
    slot: "scope",
    name: "12x Long-range",
    tag: "12x",
    description: "Maximum zoom, narrow view, strong glint.",
    cost: 1800,
    unlockLevel: 13,
    mods: { range: 10, stability: -5, zoomLevels: [8, 12], glint: 0.7 },
  },
  {
    id: "muzzle-none",
    slot: "muzzle",
    name: "No muzzle device",
    tag: "None",
    description: "Loud and bright. Nothing between you and the shot.",
    cost: 0,
    unlockLevel: 1,
    mods: {},
    hiddenInSchematic: true,
  },
  {
    id: "muzzle-suppressor",
    slot: "muzzle",
    name: "Suppressor",
    tag: "Quiet",
    description: "Much quieter shots at a small cost to range.",
    cost: 900,
    unlockLevel: 1,
    mods: { noise: -25, range: -5, suppressed: true },
  },
  {
    id: "stock-standard",
    slot: "stock",
    name: "Standard stock",
    tag: "Standard",
    description: "Fixed, light and simple.",
    cost: 0,
    unlockLevel: 1,
    mods: {},
  },
  {
    id: "stock-adjustable",
    slot: "stock",
    name: "Adjustable stock",
    tag: "Adjustable",
    description: "Better fit, steadier aim, a little heavier.",
    cost: 600,
    unlockLevel: 1,
    mods: { stability: 8, weight: 4 },
  },
  {
    id: "bipod-none",
    slot: "bipod",
    name: "No bipod",
    tag: "None",
    description: "Lightest setup. Steadiness depends on you.",
    cost: 0,
    unlockLevel: 1,
    mods: {},
    hiddenInSchematic: true,
  },
  {
    id: "bipod-light",
    slot: "bipod",
    name: "Light bipod",
    tag: "Light",
    description: "Rest the rifle for a much steadier reticle.",
    cost: 500,
    unlockLevel: 1,
    mods: { stability: 10, weight: 5 },
  },
  {
    id: "trigger-tuned",
    slot: "trigger",
    name: "Tuned trigger",
    tag: "Tuned",
    description: "Clean, predictable break.",
    cost: 0,
    unlockLevel: 1,
    mods: { accuracy: 5 },
  },
  {
    id: "ammo-standard",
    slot: "ammo",
    name: "Standard rounds",
    tag: "Standard",
    description: "Dependable and cheap.",
    cost: 0,
    unlockLevel: 1,
    mods: {},
  },
  {
    id: "ammo-match",
    slot: "ammo",
    name: "Match grade",
    tag: "Match",
    description: "Consistent rounds for better accuracy and reach.",
    cost: 400,
    unlockLevel: 1,
    mods: { accuracy: 6, range: 6, dragMul: 0.95 },
  },
];

/** Starting loadout (mirrors the Figma loadout screen). */
export const DEFAULT_PARTS: Readonly<Record<PartSlot, string>> = {
  body: "body-m28",
  barrel: "barrel-standard",
  scope: "scope-8x",
  muzzle: "muzzle-suppressor",
  stock: "stock-adjustable",
  bipod: "bipod-light",
  trigger: "trigger-tuned",
  ammo: "ammo-match",
};

export function getPart(id: string): Part | undefined {
  return PARTS.find((p) => p.id === id);
}

export function partsForSlot(slot: PartSlot): Part[] {
  return PARTS.filter((p) => p.slot === slot);
}

/**
 * Resolves stored part ids to parts, falling back to the default for any slot
 * whose id is unknown or in the wrong slot (e.g. after a content change).
 */
export function resolveParts(ids: Partial<Record<PartSlot, string>>): Record<PartSlot, Part> {
  const out = {} as Record<PartSlot, Part>;
  for (const { slot } of PART_SLOTS) {
    const candidate = ids[slot] ? getPart(ids[slot]) : undefined;
    out[slot] = candidate?.slot === slot ? candidate : (getPart(DEFAULT_PARTS[slot]) as Part);
  }
  return out;
}
