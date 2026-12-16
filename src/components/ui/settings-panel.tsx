"use client";

import type { ReactNode } from "react";
import { SENSITIVITY_RANGE, useSettingsStore, type Quality } from "@/game/store/settings-store";
import { cn } from "@/lib/cn";

/** Sensitivity, volume and quality controls (pause menu and main menu). */
export function SettingsPanel({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  const sensitivity = useSettingsStore((s) => s.sensitivity);
  const volume = useSettingsStore((s) => s.volume);
  const quality = useSettingsStore((s) => s.quality);
  const { setSensitivity, setVolume, setQuality } = useSettingsStore.getState();

  return (
    <div className={cn("flex w-full flex-col gap-4 text-left", className)}>
      <label className="flex flex-col gap-2">
        <span className="flex justify-between type-label text-ink-muted">
          Look sensitivity
          <span className="type-mono text-ink normal-case">{`${sensitivity.toFixed(1)}×`}</span>
        </span>
        <input
          type="range"
          min={SENSITIVITY_RANGE.min}
          max={SENSITIVITY_RANGE.max}
          step={SENSITIVITY_RANGE.step}
          value={sensitivity}
          onChange={(e) => setSensitivity(Number(e.target.value))}
          className="accent-accent"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="flex justify-between type-label text-ink-muted">
          Volume
          <span className="type-mono text-ink">{`${Math.round(volume * 100)}%`}</span>
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="accent-accent"
        />
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 type-label text-ink-muted">Graphics quality</legend>
        <div className="flex gap-2">
          {(["low", "high"] as Quality[]).map((q) => (
            <button
              key={q}
              type="button"
              aria-pressed={quality === q}
              onClick={() => setQuality(q)}
              className={cn(
                "flex-1 rounded-md border px-3 py-2 type-button",
                quality === q
                  ? "border-accent bg-accent-dim text-accent"
                  : "border-line bg-raised text-ink-muted hover:text-ink",
              )}
            >
              {q}
            </button>
          ))}
        </div>
      </fieldset>
      {children}
    </div>
  );
}
