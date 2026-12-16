"use client";

import { Chip } from "@/components/ui/chip";
import { useMissionStore } from "@/game/store/mission-store";
import { cn } from "@/lib/cn";
import { formatClock } from "@/lib/format";

/** Figma Objective Bar (8:294): objective + countdown. */
export function ObjectiveBar({ objective, className }: { objective: string; className?: string }) {
  const timeLeft = useMissionStore((s) => Math.ceil(s.hud.timeLeft));
  return (
    <section
      aria-label="Objective"
      className={cn(
        "flex items-center gap-4 rounded-lg border border-line bg-surface px-6 py-3 whitespace-nowrap",
        className,
      )}
    >
      <Chip>Objective</Chip>
      <p className="text-ink">{objective}</p>
      <p
        className={cn("type-mono", timeLeft <= 30 ? "text-danger" : "text-accent")}
        aria-label={`Time left ${formatClock(timeLeft)}`}
      >
        {formatClock(timeLeft)}
      </p>
    </section>
  );
}
