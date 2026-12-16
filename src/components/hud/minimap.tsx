import { TacticalMap } from "@/components/ui/tactical-map";
import type { MapLayout } from "@/game/data/types";
import { cn } from "@/lib/cn";

/** Figma Minimap (8:302): player and the approximate target zone (never the exact target). */
export function Minimap({ layout, className }: { layout: MapLayout; className?: string }) {
  return (
    <TacticalMap
      layout={layout}
      label="Minimap: your position and the approximate target zone"
      className={cn("rounded-lg border border-line bg-surface", className)}
    />
  );
}
