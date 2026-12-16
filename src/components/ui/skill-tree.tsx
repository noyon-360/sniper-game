import type { SkillBranch, SkillNodeState } from "@/game/data/types";
import { cn } from "@/lib/cn";

const NODE_CLASS: Record<SkillNodeState, string> = {
  on: "bg-accent",
  available: "border-2 border-accent",
  locked: "border border-line-strong bg-raised",
};

const NODE_LABEL: Record<SkillNodeState, string> = {
  on: "unlocked",
  available: "available",
  locked: "locked",
};

export interface SkillTreeProps {
  branches: readonly SkillBranch[];
  state: Record<string, SkillNodeState[]>;
  className?: string;
}

/** Display-only skill tree (Figma 9:278). Spending points is a later feature. */
export function SkillTree({ branches, state, className }: SkillTreeProps) {
  return (
    <div className={cn("flex gap-6 rounded-md bg-raised p-4", className)}>
      {branches.map((b) => (
        <div key={b.id} className="flex flex-1 flex-col items-center gap-3">
          <span className="type-label text-ink-muted">{b.name}</span>
          <ol className="flex flex-col gap-3" aria-label={`${b.name} skills`}>
            {Array.from({ length: b.tiers }, (_, i) => {
              const s = state[b.id]?.[i] ?? "locked";
              return (
                <li key={i} className={cn("size-10 rounded-full", NODE_CLASS[s])}>
                  <span className="sr-only">{`Tier ${i + 1}: ${NODE_LABEL[s]}`}</span>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
