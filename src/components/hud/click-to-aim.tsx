import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

export interface ClickToAimProps {
  onAim: () => void;
}

/** Shown until the pointer is locked (first visit, or after Esc). */
export function ClickToAim({ onAim }: ClickToAimProps) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center bg-canvas/50"
      onClick={onAim}
      role="presentation"
    >
      <div
        className="flex w-[360px] flex-col items-center gap-4 rounded-lg border border-line bg-surface p-6 text-center"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Ready to aim"
      >
        <span className="type-label text-ink-muted">Scope ready</span>
        <p className="text-ink-muted">
          Move the mouse to look, scroll to zoom, E to mark, click to fire. Esc pauses.
        </p>
        <Button className="w-full" onClick={onAim} autoFocus>
          Click to aim
        </Button>
        <ButtonLink href="/play/briefing" variant="secondary" className="w-full">
          Back to briefing
        </ButtonLink>
      </div>
    </div>
  );
}
