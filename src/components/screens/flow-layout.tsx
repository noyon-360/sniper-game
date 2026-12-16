"use client";

import type { ReactNode } from "react";
import { TopBar, type FlowStep } from "@/components/ui/top-bar";
import { useProfileSummary } from "@/game/store/use-profile-summary";
import { cn } from "@/lib/cn";

export interface FlowLayoutProps {
  step?: FlowStep;
  /** Grid template for the body columns, e.g. "grid-cols-[1fr_440px]". */
  columns: string;
  children: ReactNode;
  className?: string;
}

/**
 * Shared shell for the setup screens: top bar + full-height column grid.
 * Columns stretch to fill 900px-tall viewports and scroll when shorter.
 */
export function FlowLayout({ step, columns, children, className }: FlowLayoutProps) {
  const { level, cash } = useProfileSummary();
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar step={step} level={level} cash={cash} />
      <main className={cn("grid flex-1 items-stretch gap-8 p-8", columns, className)}>
        {children}
      </main>
    </div>
  );
}
