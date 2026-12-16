import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface HudCardProps {
  label: string;
  children: ReactNode;
  className?: string;
}

/** Figma HUD card shell (e.g. Operator Card 8:272): 240 wide, surface, 16 padding, 12 gap. */
export function HudCard({ label, children, className }: HudCardProps) {
  return (
    <section
      aria-label={label}
      className={cn(
        "pointer-events-none flex w-60 flex-col gap-3 rounded-lg border border-line bg-surface p-4",
        className,
      )}
    >
      <h2 className="type-label text-ink-muted">{label}</h2>
      {children}
    </section>
  );
}
