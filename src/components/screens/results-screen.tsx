"use client";

import { ButtonLink } from "@/components/ui/button-link";
import { Chip } from "@/components/ui/chip";
import { Panel } from "@/components/ui/panel";
import { ShotReplay } from "@/components/ui/shot-replay";
import { SkillTree } from "@/components/ui/skill-tree";
import { StatBar } from "@/components/ui/stat-bar";
import { StatRow } from "@/components/ui/stat-row";
import { getMission } from "@/game/data/missions";
import { MOCK_RESULT } from "@/game/data/mock-results";
import { SKILL_BRANCHES } from "@/game/data/progression";
import { formatCash, formatNumber } from "@/lib/format";
import { FlowLayout } from "./flow-layout";

/** Figma 07 Results and Level Up (9:208). Uses mock data until M7. */
export function ResultsScreen() {
  const r = MOCK_RESULT;
  const mission = getMission(r.missionId);
  const leveledUp = r.levelAfter > r.levelBefore;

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
          label={leveledUp ? `LV ${r.levelBefore} to LV ${r.levelAfter}` : `LV ${r.levelBefore}`}
          value={100}
          display="MAX"
        />
        <div className="flex flex-wrap gap-2">
          <Chip>{`+${formatNumber(r.xpGained)} XP`}</Chip>
          {r.cashGained > 0 && <Chip>{`+${formatCash(r.cashGained)}`}</Chip>}
          {r.skillPointsGained > 0 && <Chip>{`+${r.skillPointsGained} skill point`}</Chip>}
          {r.unlocks.map((u) => (
            <Chip key={u}>{`New: ${u}`}</Chip>
          ))}
        </div>
        <h3 className="type-label text-ink-muted">Skill tree</h3>
        <SkillTree branches={SKILL_BRANCHES} state={r.skillTree} />
        <div className="mt-auto flex flex-col gap-4">
          <ButtonLink href="/play/area" className="w-full">
            Next mission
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
