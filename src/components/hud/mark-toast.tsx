import type { MarkResult } from "@/game/systems/mission-rules";
import { cn } from "@/lib/cn";

const COPY: Record<MarkResult, { text: string; tone: string }> = {
  correct: { text: "Target marked", tone: "text-success" },
  wrong: { text: "Wrong mark · the crowd noticed", tone: "text-danger" },
  none: { text: "Nobody under the reticle", tone: "text-ink-muted" },
};

/** Brief feedback under the reticle after pressing E. Re-keyed per attempt. */
export function MarkToast({ result, className }: { result: MarkResult; className?: string }) {
  const c = COPY[result];
  return (
    <p
      role="status"
      className={cn(
        "animate-[toast-fade_1.8s_ease-out_forwards] rounded-sm bg-surface/85 px-3 py-1 type-label motion-reduce:animate-none",
        c.tone,
        className,
      )}
    >
      {c.text}
    </p>
  );
}
