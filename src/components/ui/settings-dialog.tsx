"use client";

import { useEffect, useRef, useState } from "react";
import { useProfileStore } from "@/game/store/profile-store";
import { Button } from "./button";
import { SettingsPanel } from "./settings-panel";

/** Settings in a modal <dialog> (focus trap, Esc to close), with Reset progress. */
export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const close = () => {
    setConfirming(false);
    onClose();
  };

  return (
    <dialog
      ref={ref}
      onClose={close}
      aria-labelledby="settings-title"
      className="m-auto w-[420px] rounded-lg border border-line bg-surface p-6 text-ink backdrop:bg-canvas/70"
    >
      <div className="flex flex-col gap-5">
        <h2 id="settings-title" className="type-heading">
          Settings
        </h2>
        <SettingsPanel />
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <span className="type-label text-ink-muted">Progress</span>
          {confirming ? (
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="flex-1 border-danger text-danger"
                onClick={() => {
                  useProfileStore.getState().resetProgress();
                  setConfirming(false);
                }}
              >
                Yes, reset
              </Button>
              <Button variant="ghost" className="flex-1" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              Reset progress
            </Button>
          )}
        </div>
        <Button onClick={close} autoFocus>
          Done
        </Button>
      </div>
    </dialog>
  );
}
