import { targetTraits, describeTarget, type TargetDescription } from "@/game/systems/target";
import { cn } from "@/lib/cn";
import { TraitIcon } from "./trait-icon";

export interface TargetCardProps {
  description: TargetDescription;
  className?: string;
}

/**
 * Target description in words and as an icon strip (MVP_PROMPT §6.8). Not in
 * the Figma HUD frame; built from the HUD card tokens and placed in the empty
 * top-left corner.
 */
export function TargetCard({ description, className }: TargetCardProps) {
  return (
    <section
      aria-label={`Target: ${describeTarget(description)}`}
      className={cn("flex flex-col gap-2 rounded-lg border border-line bg-surface p-4", className)}
    >
      <h2 className="type-label text-ink-muted">Target</h2>
      <ul className="flex flex-wrap gap-2">
        {targetTraits(description).map((t) => (
          <li
            key={t.kind}
            className="flex h-6 items-center gap-1.5 rounded-sm bg-raised px-2 type-label text-ink"
          >
            <TraitIcon trait={t} />
            {t.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
