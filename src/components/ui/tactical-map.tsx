import type { ReactNode } from "react";
import type { MapLayout } from "@/game/data/types";
import { cn } from "@/lib/cn";

const ZONE_FILL: Record<MapLayout["zones"][number]["kind"], string> = {
  forest: "fill-success",
  water: "fill-info",
  rock: "fill-line-strong",
};

export interface TacticalMapProps {
  layout: MapLayout;
  /** Accessible description of what the map shows. */
  label: string;
  /** HTML overlay (e.g. distance / wind readouts), positioned over the map. */
  children?: ReactNode;
  className?: string;
}

/**
 * Schematic top-down map (Figma "Terrain Preview" 6:210 and "Map" 7:360).
 * Drawn from data so each area/mission can define its own layout.
 */
export function TacticalMap({ layout, label, children, className }: TacticalMapProps) {
  const { width, height, zones, road, player, targetZone } = layout;
  return (
    <div className={cn("relative overflow-hidden rounded-md bg-raised", className)}>
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full"
      >
        {zones.map((z, i) => (
          <rect
            key={i}
            x={z.x}
            y={z.y}
            width={z.w}
            height={z.h}
            className={ZONE_FILL[z.kind]}
            opacity={z.opacity}
          />
        ))}
        {road && (
          <rect
            x={0}
            y={road.y}
            width={width}
            height={road.h}
            className="fill-line-strong"
            opacity={0.9}
          />
        )}
        <circle cx={player.x} cy={player.y} r={player.r} className="fill-accent" />
        <circle
          cx={targetZone.x}
          cy={targetZone.y}
          r={targetZone.r}
          className="fill-none stroke-danger"
          strokeWidth={2}
        />
      </svg>
      {children}
    </div>
  );
}
