import type { PartSlot } from "@/game/data/types";
import { cn } from "@/lib/cn";

type Shape = { x: number; y: number; w: number; h: number; rx?: number; base: string };

/* Geometry from Figma "Rifle Schematic" (7:173), 588×380 at 1440 wide.
   Each slot owns the shapes that light up when that slot is selected. */
const SHAPES: Record<PartSlot, Shape[]> = {
  stock: [{ x: 37, y: 197, w: 144, h: 48.6, rx: 12.6, base: "fill-line-strong" }],
  trigger: [{ x: 190, y: 233, w: 30.6, h: 52.2, rx: 7.2, base: "fill-line-strong" }],
  body: [{ x: 172, y: 179, w: 117, h: 45, rx: 7.2, base: "fill-line" }],
  ammo: [{ x: 227.8, y: 222.2, w: 39.6, h: 55.8, rx: 5.4, base: "fill-line" }],
  barrel: [{ x: 289, y: 193.4, w: 207, h: 14.4, rx: 3.6, base: "fill-line-strong" }],
  muzzle: [{ x: 496, y: 188, w: 36, h: 25.2, rx: 5.4, base: "fill-raised" }],
  bipod: [
    { x: 415, y: 207.8, w: 5.4, h: 68.4, rx: 1.8, base: "fill-line-strong" },
    { x: 447.4, y: 207.8, w: 5.4, h: 68.4, rx: 1.8, base: "fill-line-strong" },
    { x: 409.6, y: 274.4, w: 16.2, h: 5.4, rx: 1.8, base: "fill-line-strong" },
    { x: 442, y: 274.4, w: 16.2, h: 5.4, rx: 1.8, base: "fill-line-strong" },
  ],
  scope: [{ x: 172, y: 132.2, w: 135, h: 30.6, rx: 9, base: "fill-line-strong" }],
};

const SCOPE_MOUNTS = [190, 262];
const SCOPE_LENSES = [181.9, 320.5];

/** Hotspot marker centre + label position (label is drawn to the right). */
const HOTSPOTS: { slot: PartSlot; label: string; cx: number; cy: number }[] = [
  { slot: "scope", label: "Scope", cx: 237.7, cy: 96.2 },
  { slot: "stock", label: "Stock", cx: 80.2, cy: 267.2 },
  { slot: "muzzle", label: "Muzzle", cx: 494.2, cy: 150.2 },
  { slot: "bipod", label: "Bipod", cx: 417.7, cy: 303.2 },
  { slot: "barrel", label: "Barrel", cx: 368.2, cy: 168.2 },
];

export interface RifleSchematicProps {
  selected: PartSlot;
  /** Slots whose equipped part has no physical presence (drawn faded). */
  dimmed?: readonly PartSlot[];
  onSelect: (slot: PartSlot) => void;
  className?: string;
}

/** Rifle silhouette with the selected slot highlighted and clickable hotspots. */
export function RifleSchematic({
  selected,
  dimmed = [],
  onSelect,
  className,
}: RifleSchematicProps) {
  const fillFor = (slot: PartSlot, base: string) => (slot === selected ? "fill-accent" : base);
  const opacityFor = (slot: PartSlot) => (dimmed.includes(slot) ? 0.25 : 1);
  const scopeOn = selected === "scope";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border border-line bg-surface",
        // 50px blueprint grid in border/default at 35% (Figma Grid V/H).
        "bg-[linear-gradient(to_right,color-mix(in_srgb,var(--color-line)_35%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_srgb,var(--color-line)_35%,transparent)_1px,transparent_1px)] bg-size-[50px_50px]",
        className,
      )}
    >
      <svg
        viewBox="0 0 588 380"
        className="block h-full w-full"
        role="group"
        aria-label="Rifle schematic"
      >
        {SCOPE_MOUNTS.map((x) => (
          <rect key={x} x={x} y={162.8} width={10.8} height={18} className="fill-line-strong" />
        ))}
        {(Object.keys(SHAPES) as PartSlot[]).map((slot) => (
          <g key={slot} opacity={opacityFor(slot)} className="transition-opacity">
            {SHAPES[slot].map((s, i) => (
              <rect
                key={i}
                x={s.x}
                y={s.y}
                width={s.w}
                height={s.h}
                rx={s.rx}
                className={cn("transition-colors", fillFor(slot, s.base))}
              />
            ))}
          </g>
        ))}
        <g opacity={opacityFor("scope")}>
          {SCOPE_LENSES.map((cx) => (
            <circle
              key={cx}
              cx={cx}
              cy={147.5}
              r={19.8}
              strokeWidth={1.8}
              className={
                scopeOn ? "fill-accent-dim stroke-accent" : "fill-raised stroke-line-strong"
              }
            />
          ))}
        </g>
        {HOTSPOTS.map((h) => {
          const active = h.slot === selected;
          return (
            <foreignObject key={h.slot} x={h.cx - 7.2} y={h.cy - 7.2} width={90} height={16}>
              <button
                type="button"
                onClick={() => onSelect(h.slot)}
                aria-pressed={active}
                className={cn(
                  "flex cursor-pointer items-center gap-[5px] rounded-sm text-[10.8px] leading-[14.4px] font-semibold tracking-[0.1em] uppercase",
                  active ? "text-accent" : "text-ink-muted hover:text-ink",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "size-[14.4px] shrink-0 rounded-full border-[1.8px]",
                    active ? "border-accent" : "border-ink-muted",
                  )}
                />
                {h.label}
              </button>
            </foreignObject>
          );
        })}
      </svg>
    </div>
  );
}
