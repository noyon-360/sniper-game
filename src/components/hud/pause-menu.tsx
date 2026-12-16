import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { SettingsPanel } from "@/components/ui/settings-panel";

export interface PauseMenuProps {
  seed: number | null;
  onResume: () => void;
  onRestart: () => void;
}

/** Esc releases the cursor and pauses the simulation; this menu resumes it. */
export function PauseMenu({ seed, onResume, onRestart }: PauseMenuProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-canvas/70">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="flex w-[400px] flex-col items-center gap-4 rounded-lg border border-line bg-surface p-6 text-center"
      >
        <span className="type-label text-ink-muted">Paused</span>
        <h2 id="pause-title" className="type-heading text-ink">
          Hold position
        </h2>
        <Button className="w-full" onClick={onResume} autoFocus>
          Resume
        </Button>
        <SettingsPanel />
        <div className="flex w-full gap-3">
          <Button variant="secondary" className="flex-1" onClick={onRestart}>
            Restart
          </Button>
          <ButtonLink href="/play/briefing" variant="ghost" className="flex-1">
            Quit
          </ButtonLink>
        </div>
        {seed !== null && <p className="type-mono text-ink-muted">{`Seed ${seed}`}</p>}
      </div>
    </div>
  );
}
