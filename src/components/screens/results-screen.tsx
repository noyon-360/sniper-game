"use client";

import { ButtonLink } from "@/components/ui/button-link";
import { Chip } from "@/components/ui/chip";
import { Panel } from "@/components/ui/panel";
import { ShotReplay } from "@/components/ui/shot-replay";
import { SkillTree } from "@/components/ui/skill-tree";
import { StatBar } from "@/components/ui/stat-bar";
import { StatRow } from "@/components/ui/stat-row";
import { getMission } from "@/game/data/missions";
import { MAX_LEVEL, SKILL_BRANCHES } from "@/game/data/progression";
import { useProfileStore } from "@/game/store/profile-store";
import { levelProgress } from "@/game/systems/progression";
import { formatCash, formatNumber } from "@/lib/format";
import { FlowLayout } from "./flow-layout";

/** Figma 07 Results and Level Up (9:208), from the last mission played. */
export function ResultsScreen() {
  const r = useProfileStore((s) => s.lastResult);
  const xp = useProfileStore((s) => s.xp);
  if (!r) {
    return (
      <FlowLayout columns="grid-cols-1">
        <Panel className="mx-auto mt-24 max-w-[480px] items-center text-center">
          <h1 className="type-heading">No mission yet</h1>
          <p className="text-ink-muted">Finish a mission to see your results here.</p>
          <ButtonLink href="/play/area">Start mission</ButtonLink>
        </Panel>
      </FlowLayout>
    );
  }
  const mission = getMission(r.missionId);
  const leveledUp = r.levelAfter > r.levelBefore;
  const progress = levelProgress(xp, MAX_LEVEL);

  return (
    <FlowLayout columns="grid-cols-[1fr_560px]">
      <section className="flex min-w-0 flex-col gap-4" aria-labelledby="results-heading">
        <div className="flex flex-wrap gap-2">
          {r.tags.map((t) => (
            <Chip key={t}>{t}</Chip>
          ))}
        </div>
        <h1 id="results-heading" className="type-display text-balance uppercase">
          {mission.name}
        </h1>
        <p className="max-w-[620px] text-ink-muted">{r.summary}</p>

        <Panel className="gap-3">
          <h2 className="type-label text-ink-muted">Performance</h2>
          <dl className="flex flex-col gap-3">
            {r.performance.map((p) => (
              <StatRow key={p.label} label={p.label} value={p.value} />
            ))}
          </dl>
        </Panel>

        <Panel className="flex-1 gap-3">
          <h2 className="type-label text-ink-muted">Best shot replay</h2>
          <ShotReplay replay={r.replay} />
          <p className="flex flex-wrap gap-6 type-mono text-accent">
            <span>{`FLIGHT ${r.replay.flightTimeS.toFixed(2)} s`}</span>
            <span>{`WIND DRIFT ${r.replay.windDriftMil.toFixed(1)} MIL`}</span>
            <span>{`DROP ${r.replay.dropMil.toFixed(1)} MIL`}</span>
          </p>
        </Panel>
      </section>

      <Panel as="aside" aria-label="Rewards">
        <h2 className="type-heading text-accent">{leveledUp ? "LEVEL UP!" : "REWARDS"}</h2>
        <StatBar
          label={leveledUp ? `LV ${r.levelBefore} to LV ${r.levelAfter}` : `LV ${r.levelAfter}`}
          value={progress.required > 0 ? (progress.current / progress.required) * 100 : 100}
          display={
            progress.required > 0
              ? `${formatNumber(progress.current)} / ${formatNumber(progress.required)} XP`
              : "MAX"
          }
        />
        <div className="flex flex-wrap gap-2">
          <Chip>{`+${formatNumber(r.xpGained)} XP`}</Chip>
          {r.cashGained > 0 && <Chip>{`+${formatCash(r.cashGained)}`}</Chip>}
          {r.skillPointsGained > 0 && (
            <Chip>{`+${r.skillPointsGained} skill point${r.skillPointsGained === 1 ? "" : "s"}`}</Chip>
          )}
          {r.unlocks.map((u) => (
            <Chip key={u}>{`New: ${u}`}</Chip>
          ))}
        </div>
        <h3 className="type-label text-ink-muted">Skill tree</h3>
        <SkillTree branches={SKILL_BRANCHES} state={r.skillTree} />
        <div className="mt-auto flex flex-col gap-4">
          <ButtonLink href="/play/briefing" className="w-full">
            {r.success ? "Next mission" : "Try again"}
          </ButtonLink>
          <div className="grid grid-cols-2 gap-3">
            <ButtonLink href="/play/loadout" variant="secondary">
              Upgrade loadout
            </ButtonLink>
            <ButtonLink href="/" variant="ghost">
              Main menu
            </ButtonLink>
          </div>
        </div>
      </Panel>
    </FlowLayout>
  );
}
