"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Chip } from "@/components/ui/chip";
import { ScopeRings } from "@/components/ui/scope-rings";
import { SettingsDialog } from "@/components/ui/settings-dialog";
import { StatBar } from "@/components/ui/stat-bar";
import { DAILY_CHALLENGE } from "@/game/data/missions";
import { useProfileSummary } from "@/game/store/use-profile-summary";
import { formatNumber } from "@/lib/format";

/** Figma 01 Main Menu (6:116). */
export function MainMenuScreen() {
  const { level, rank, current, required } = useProfileSummary();
  const pct = required > 0 ? (current / required) * 100 : 100;
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      <main className="flex w-[640px] shrink-0 flex-col justify-center gap-6 p-12">
        <Chip className="self-start">Season 1 · Winter War</Chip>
        <h1 className="type-display">
          OVERWATCH
          <br />
          GHOST
        </h1>
        <p className="max-w-[460px] text-ink-muted">
          Read the wind. Hold your breath. Take the one shot that matters.
        </p>
        <nav aria-label="Main menu" className="flex w-80 flex-col gap-3">
          <ButtonLink href="/play/area">Start mission</ButtonLink>
          <ButtonLink href="/play/loadout" variant="secondary">
            Loadout
          </ButtonLink>
          <ButtonLink href="/play/operator" variant="secondary">
            Operators
          </ButtonLink>
          <Button variant="ghost" disabled>
            Training academy
            <Chip tone="muted">Soon</Chip>
          </Button>
          <Button variant="ghost" onClick={() => setSettingsOpen(true)}>
            Settings
          </Button>
        </nav>
        <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      </main>

      <aside className="relative flex-1 overflow-hidden bg-surface" aria-label="Operator status">
        <ScopeRings className="absolute top-1/2 left-1/2 size-[min(560px,62vh)] -translate-x-1/2 -translate-y-1/2" />

        <div className="absolute top-12 right-6 flex flex-col gap-3 rounded-lg border border-line bg-raised px-6 py-4">
          <span className="type-label text-ink-muted">Operator rank</span>
          <p className="type-title uppercase">{`${rank} · LV ${level}`}</p>
          <StatBar
            className="w-[300px]"
            label="XP to next level"
            value={pct}
            display={required > 0 ? `${formatNumber(current)} / ${formatNumber(required)}` : "MAX"}
          />
        </div>

        <div className="absolute inset-x-[60px] bottom-14 flex h-16 items-center gap-4 rounded-lg border border-accent bg-accent-dim px-6">
          <Chip>Daily</Chip>
          <p className="truncate">{DAILY_CHALLENGE}</p>
        </div>
      </aside>
    </div>
  );
}
