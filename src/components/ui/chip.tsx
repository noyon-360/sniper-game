import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ChipTone = "accent" | "muted";

/* Figma: Chip (2:16) is the accent tone. `muted` is an extension for
   LOCKED / SOON states, built from existing tokens. */
const tones: Record<ChipTone, string> = {
  accent: "border-accent bg-accent-dim text-accent",
  muted: "border-line-strong bg-raised text-ink-muted",
};

export interface ChipProps {
  children: ReactNode;
  tone?: ChipTone;
  className?: string;
}

export function Chip({ children, tone = "accent", className }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-1 type-label whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
