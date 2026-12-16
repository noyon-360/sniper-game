import { cn } from "@/lib/cn";

export type StatBarTone = "accent" | "success" | "danger" | "info";

const fillTones: Record<StatBarTone, string> = {
  accent: "bg-accent",
  success: "bg-success",
  danger: "bg-danger",
  info: "bg-info",
};

export interface StatBarProps {
  label: string;
  /** Fill amount, 0–100. Clamped. */
  value: number;
  /** Text shown on the right; defaults to the rounded value (e.g. "Medium", "4.2 s"). */
  display?: string;
  tone?: StatBarTone;
  /** Skip the fill transition (for values that update many times a second). */
  instant?: boolean;
  className?: string;
}

/**
 * Figma: StatBar (5:342). The fill animates via a scaleX transform (GPU-only,
 * cheap enough for HUD use); global reduced-motion CSS disables the transition.
 */
export function StatBar({
  label,
  value,
  display,
  tone = "accent",
  instant = false,
  className,
}: StatBarProps) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-valuetext={display}
      className={cn("flex w-full flex-col gap-1.5", className)}
    >
      <div className="flex items-start justify-between gap-2 whitespace-nowrap">
        <span className="type-label text-ink-muted">{label}</span>
        <span className="type-mono text-ink">{display ?? Math.round(pct)}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-[3px] bg-raised">
        <div
          className={cn(
            "h-full w-full origin-left",
            !instant && "transition-transform duration-500 ease-out",
            fillTones[tone],
          )}
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
    </div>
  );
}
