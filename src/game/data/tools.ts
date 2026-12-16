import type { Tool } from "./types";

export const TOOLS: readonly Tool[] = [
  {
    id: "rangefinder",
    name: "Rangefinder",
    description: "Shows exact distance and elevation hold.",
  },
  { id: "wind-meter", name: "Wind meter", description: "Precise wind readout and wind hold." },
  {
    id: "spotter-scope",
    name: "Spotter scope",
    description: "Your spotter calls out hints about the target.",
  },
  {
    id: "ghillie-suit",
    name: "Ghillie suit",
    description: "Blend in. Detection builds more slowly.",
    detectionMul: 0.7,
  },
  { id: "decoy", name: "Decoy", description: "A distraction that draws attention away from you." },
];

export const DEFAULT_TOOL_IDS: readonly string[] = ["rangefinder", "wind-meter", "spotter-scope"];

export function getTool(id: string): Tool | undefined {
  return TOOLS.find((t) => t.id === id);
}
