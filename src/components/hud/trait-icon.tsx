import { coatOf, carryOf, scarfOf, type CoatId } from "@/game/data/npc-traits";
import type { TraitChip } from "@/game/systems/target";

/**
 * 16px glyphs for the target's traits. Coat and scarf swatches use the NPC
 * material colours from data so the icon matches what you see in the scope.
 */
export function TraitIcon({ trait }: { trait: TraitChip }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", "aria-hidden": true } as const;
  switch (trait.kind) {
    case "coat":
      return (
        <svg {...common}>
          <path
            d="M5 2 L8 4 L11 2 L14 5 L12 7 L12 14 L4 14 L4 7 L2 5 Z"
            style={{ fill: coatOf(trait.id as CoatId).color }}
            className="stroke-ink"
            strokeWidth={1}
          />
        </svg>
      );
    case "hat":
      return (
        <svg {...common} className="fill-none stroke-ink" strokeWidth={1.5}>
          {trait.id === "tall" ? (
            <path d="M5 3 H11 V11 H5 Z M2 12 H14" />
          ) : trait.id === "cap" ? (
            <path d="M3 10 A5 5 0 0 1 13 10 Z M13 10 H15" />
          ) : (
            <path d="M3 11 A5 6 0 0 1 13 11 Z M3 12 H13" />
          )}
        </svg>
      );
    case "scarf":
      return (
        <svg {...common}>
          <path
            d="M2 5 H14 V8 H11 V14 H8 V8 H2 Z"
            style={{ fill: scarfOf(trait.id as "red").color }}
            className="stroke-ink"
            strokeWidth={1}
          />
        </svg>
      );
    case "carry":
      return (
        <svg {...common}>
          <path
            d={
              trait.id === "bag"
                ? "M3 6 H13 L12 14 H4 Z M6 6 A2 2 0 0 1 10 6"
                : "M2 5 H14 V13 H2 Z M6 5 V3 H10 V5"
            }
            style={{ fill: carryOf(trait.id as "bag").color }}
            className="stroke-ink"
            strokeWidth={1}
          />
        </svg>
      );
  }
}
