import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { FAIL_COPY, type MissionOutcome } from "@/game/systems/mission-rules";
import { cn } from "@/lib/cn";

export interface MissionBannerProps {
  outcome: MissionOutcome;
  onRetry: () => void;
}

/** Success / fail banner shown once the shot lands. */
export function MissionBanner({ outcome, onRetry }: MissionBannerProps) {
  const success = outcome.status === "success";
  const copy = success
    ? { title: "Target down", body: "Clean shot. Extract before the patrol arrives." }
    : FAIL_COPY[outcome.reason ?? "timeout"];
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-canvas/60">
      <div
        role="alertdialog"
        aria-labelledby="mission-banner-title"
        className={cn(
          "flex w-[420px] flex-col items-center gap-4 rounded-lg border bg-surface p-6 text-center",
          success ? "border-success" : "border-danger",
        )}
      >
        <span className={cn("type-label", success ? "text-success" : "text-danger")}>
          {success ? "Mission complete" : "Mission failed"}
        </span>
        <h2 id="mission-banner-title" className="type-heading text-ink">
          {copy.title}
        </h2>
        <p className="text-ink-muted">{copy.body}</p>
        <ButtonLink href="/play/results" className="w-full" autoFocus>
          View results
        </ButtonLink>
        <div className="flex w-full gap-3">
          <Button variant="secondary" className="flex-1" onClick={onRetry}>
            Retry
          </Button>
          <ButtonLink href="/play/briefing" variant="ghost" className="flex-1">
            Briefing
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
