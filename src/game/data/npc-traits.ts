/**
 * NPC appearance options (MVP_PROMPT §6.7). Colours are 3D material colours
 * (scene data, not UI tokens); labels feed the target description.
 */
export const COATS = [
  { id: "grey", label: "Grey coat", color: "#8a8f94" },
  { id: "charcoal", label: "Charcoal coat", color: "#33373b" },
  { id: "navy", label: "Navy coat", color: "#2b3a5c" },
  { id: "olive", label: "Olive coat", color: "#55603a" },
  { id: "tan", label: "Tan coat", color: "#a88a5e" },
  { id: "maroon", label: "Maroon coat", color: "#6b2a2e" },
] as const;

export const HATS = [
  { id: "none", label: "No hat" },
  { id: "beanie", label: "Beanie" },
  { id: "cap", label: "Cap" },
  { id: "tall", label: "Tall hat" },
] as const;

export const SCARVES = [
  { id: "none", label: "No scarf", color: "#000000" },
  { id: "red", label: "Red scarf", color: "#b8322f" },
  { id: "blue", label: "Blue scarf", color: "#3069b8" },
  { id: "green", label: "Green scarf", color: "#3a8a4a" },
] as const;

export const CARRIES = [
  { id: "none", label: "Empty-handed", color: "#000000" },
  { id: "briefcase", label: "Briefcase", color: "#3b2a1e" },
  { id: "bag", label: "Bag", color: "#7a6a4f" },
] as const;

export type CoatId = (typeof COATS)[number]["id"];
export type HatId = (typeof HATS)[number]["id"];
export type ScarfId = (typeof SCARVES)[number]["id"];
export type CarryId = (typeof CARRIES)[number]["id"];

export const HAT_COLOR = "#26282b";
export const SKIN_TONES = ["#e3c3a8", "#c49a7a", "#8d6347"] as const;
export const DOWN_COLOR = "#7d8287";
export const MARK_RING_COLOR = "#f2a93b";

export const coatOf = (id: CoatId) => COATS.find((c) => c.id === id)!;
export const hatOf = (id: HatId) => HATS.find((c) => c.id === id)!;
export const scarfOf = (id: ScarfId) => SCARVES.find((c) => c.id === id)!;
export const carryOf = (id: CarryId) => CARRIES.find((c) => c.id === id)!;
