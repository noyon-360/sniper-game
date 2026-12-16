"use client";

import { useEffect } from "react";
import { TargetCard } from "@/components/hud/target-card";
import { ButtonLink } from "@/components/ui/button-link";
import { Chip } from "@/components/ui/chip";
import { Panel } from "@/components/ui/panel";
import { StatBar } from "@/components/ui/stat-bar";
import { TacticalMap } from "@/components/ui/tactical-map";
import { getArea } from "@/game/data/areas";
import { getMission } from "@/game/data/missions";
import { getOperator } from "@/game/data/operators";
import { resolveParts } from "@/game/data/parts";
import { getTool } from "@/game/data/tools";
import type { Mission } from "@/game/data/types";
import { useLoadoutStore } from "@/game/store/loadout-store";
import { useMissionStore } from "@/game/store/mission-store";
import { useSelectionStore } from "@/game/store/selection-store";
import { generateCrowd } from "@/game/systems/target";
import { cn } from "@/lib/cn";
import { formatCash } from "@/lib/format";
import { parseSeed } from "@/lib/random";
import { FlowLayout } from "./flow-layout";

const OBJECTIVE_STYLE: Record<
  Mission["objectives"][number]["kind"],
  { box: string; text: string }
> = {
  primary: { box: "border-accent", text: "text-accent" },
  secondary: { box: "border-info", text: "text-info" },
  bonus: { box: "border-success", text: "text-success" },
};

/** Figma 05 Mission Briefing (7:302). */
export function BriefingScreen() {
  const missionId = useSelectionStore((s) => s.missionId);
  const areaId = useSelectionStore((s) => s.areaId);
  const timeOfDay = useSelectionStore((s) => s.timeOfDay);
  const operatorId = useSelectionStore((s) => s.operatorId);
  const partIds = useLoadoutStore((s) => s.parts);
  const toolIds = useLoadoutStore((s) => s.tools);
  const description = useMissionStore((s) => s.description);

  const mission = getMission(missionId);

  // Pick this run's seed now so the briefing can describe the target.
  useEffect(() => {
    const seed = parseSeed(null);
    useMissionStore
      .getState()
      .prepare(seed, generateCrowd(seed, getMission(missionId).crowdSize).description);
  }, [missionId]);

  const area = getArea(areaId);
  const op = getOperator(operatorId);
  const parts = resolveParts(partIds);

  const loadoutSummary = [
    op.codename,
    parts.body.name,
    parts.scope.name,
    ...(parts.muzzle.hiddenInSchematic ? [] : [parts.muzzle.name]),
    parts.ammo.name,
    ...toolIds.map((id) => getTool(id)?.name).filter((n): n is string => Boolean(n)),
  ].join(" · ");

  const [minRange, maxRange] = mission.rangeMeters;
  const weather = area.weatherChips.filter((w) => !w.toLowerCase().startsWith("wind"));

  return (
    <FlowLayout step="briefing" columns="grid-cols-[1fr_480px]">
      <section className="flex min-w-0 flex-col gap-4" aria-labelledby="mission-heading">
        <div className="flex flex-wrap gap-2">
          <Chip>{mission.type}</Chip>
          <Chip>{area.name}</Chip>
          <Chip>{timeOfDay}</Chip>
        </div>
        <h1 id="mission-heading" className="type-display text-balance uppercase">
          {mission.name}
        </h1>
        <p className="max-w-[640px] text-ink-muted">{mission.brief}</p>

        <Panel className="gap-3">
          <h2 className="type-label text-ink-muted">Objectives</h2>
          <ul className="flex flex-col gap-3">
            {mission.objectives.map((o) => (
              <li key={o.id} className="flex items-center gap-4">
                <span
                  aria-hidden
                  className={cn(
                    "size-[18px] shrink-0 rounded-sm border-2 bg-raised",
                    OBJECTIVE_STYLE[o.kind].box,
                  )}
                />
                <span className={cn("w-[90px] shrink-0 type-label", OBJECTIVE_STYLE[o.kind].text)}>
                  {o.kind}
                </span>
                <span>{o.text}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="flex-1">
          <h2 className="type-label text-ink-muted">Risk assessment</h2>
          <div className="grid grid-cols-3 gap-8">
            {mission.risks.map((r) => (
              <StatBar key={r.label} label={r.label} value={r.value} display={r.display} />
            ))}
          </div>
          <h2 className="type-label text-ink-muted">Spotter notes</h2>
          <ul className="flex flex-col gap-4">
            {mission.spotterNotes.map((n) => (
              <li key={n} className="flex gap-2">
                <span aria-hidden>•</span>
                {n}
              </li>
            ))}
          </ul>
          <h2 className="type-label text-ink-muted">Threats</h2>
          <div className="flex flex-wrap gap-2">
            {mission.threats.map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
          </div>
          <p className="mt-auto type-mono whitespace-pre-wrap text-accent">
            {`REWARD   ${formatCash(mission.reward.cash)}   ·   ${mission.reward.xp}+ XP   ·   +${mission.reward.skillPoints} SKILL POINT`}
          </p>
        </Panel>
      </section>

      <Panel as="aside" aria-label="Tactical overview">
        <h2 className="type-label text-ink-muted">Tactical map</h2>
        <TacticalMap
          layout={mission.tacticalMap}
          label="Tactical map: your ridge position and the target zone on the valley road"
        >
          <p className="absolute bottom-3 left-4 type-mono whitespace-pre text-accent">{`DISTANCE  ${minRange}–${maxRange} m`}</p>
          <p className="absolute right-4 bottom-3 type-mono whitespace-pre text-info">{`WIND  →  ${area.baseWindMps} m/s`}</p>
        </TacticalMap>
        <h3 className="type-label text-ink-muted">Forecast</h3>
        <div className="flex flex-wrap gap-2">
          <Chip>{timeOfDay}</Chip>
          {weather.map((w) => (
            <Chip key={w}>{w}</Chip>
          ))}
          <Chip>{`${area.temperatureC}°C`}</Chip>
        </div>
        <h3 className="type-label text-ink-muted">Loadout</h3>
        <p>{loadoutSummary}</p>
        {description && <TargetCard description={description} className="bg-raised" />}
        <div className="mt-auto flex flex-col gap-4">
          <ButtonLink href="/play/mission" className="w-full">
            Start mission
          </ButtonLink>
          <ButtonLink href="/play/loadout" variant="secondary" className="w-full">
            Back to loadout
          </ButtonLink>
        </div>
      </Panel>
    </FlowLayout>
  );
}
