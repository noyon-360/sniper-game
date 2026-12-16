"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Chip } from "@/components/ui/chip";
import { ItemCard } from "@/components/ui/item-card";
import { Panel } from "@/components/ui/panel";
import { StatBar } from "@/components/ui/stat-bar";
import { TacticalMap } from "@/components/ui/tactical-map";
import { AREAS, getArea } from "@/game/data/areas";
import type { TimeOfDay } from "@/game/data/types";
import { useSelectionStore } from "@/game/store/selection-store";
import { FlowLayout } from "./flow-layout";

const TIMES: TimeOfDay[] = ["dawn", "noon", "night"];

/** 0..1 condition → word. Visibility reads differently ("Reduced", not "Medium"). */
function levelWord(v: number): string {
  return v < 0.34 ? "Low" : v < 0.67 ? "Medium" : "High";
}
function visibilityWord(v: number): string {
  return v < 0.34 ? "Poor" : v < 0.67 ? "Reduced" : "Clear";
}

/** Figma 02 Area Select (6:158). */
export function AreaSelectScreen() {
  const areaId = useSelectionStore((s) => s.areaId);
  const timeOfDay = useSelectionStore((s) => s.timeOfDay);
  const setArea = useSelectionStore((s) => s.setArea);
  const setTimeOfDay = useSelectionStore((s) => s.setTimeOfDay);
  const area = getArea(areaId);
  const c = area.conditions;

  return (
    <FlowLayout step="area" columns="grid-cols-[1fr_440px]">
      <section className="flex min-w-0 flex-col gap-4" aria-labelledby="area-heading">
        <h1 id="area-heading" className="type-heading">
          SELECT AREA
        </h1>
        <div className="grid grid-cols-3 gap-4">
          {AREAS.map((a) => (
            <ItemCard
              key={a.id}
              tag={a.tag}
              title={a.name}
              subtitle={a.description}
              selected={a.id === areaId}
              locked={a.locked}
              onSelect={() => setArea(a.id)}
            />
          ))}
        </div>
        <Panel className="flex-1 flex-row gap-6">
          <TacticalMap
            layout={area.previewMap}
            label={`${area.name} terrain preview: your position and the target zone`}
            className="w-[360px] shrink-0 self-start"
          />
          <div className="flex min-w-0 flex-col gap-3">
            <h2 className="type-label text-ink-muted">Area intel</h2>
            <ul className="flex flex-col gap-3">
              {area.intel.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden>•</span>
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      </section>

      <Panel as="aside" aria-label={`${area.name} details`}>
        <h2 className="type-heading text-accent uppercase">{area.name}</h2>
        <p className="text-ink-muted">{area.description}</p>

        <h3 className="type-label text-ink-muted">Time of day</h3>
        <div className="flex gap-2" role="group" aria-label="Time of day">
          {TIMES.map((t) => {
            const allowed = area.allowedTimes.includes(t);
            return (
              <Button
                key={t}
                variant={t === timeOfDay ? "primary" : "secondary"}
                aria-pressed={t === timeOfDay}
                disabled={!allowed}
                title={allowed ? undefined : "Coming soon"}
                onClick={() => setTimeOfDay(t)}
              >
                {t}
              </Button>
            );
          })}
        </div>

        <h3 className="type-label text-ink-muted">Weather</h3>
        <div className="flex flex-wrap gap-2">
          {area.weatherChips.map((w) => (
            <Chip key={w}>{w}</Chip>
          ))}
        </div>

        <h3 className="type-label text-ink-muted">Conditions</h3>
        <StatBar
          label="Wind strength"
          value={c.windStrength * 100}
          display={levelWord(c.windStrength)}
        />
        <StatBar
          label="Visibility"
          value={c.visibility * 100}
          display={visibilityWord(c.visibility)}
        />
        <StatBar label="Cold effect" value={c.coldEffect * 100} display={levelWord(c.coldEffect)} />
        <StatBar
          label="Enemy alertness"
          value={c.enemyAlertness * 100}
          display={levelWord(c.enemyAlertness)}
        />

        <ButtonLink href="/play/operator" className="mt-auto w-full">
          Continue to operator
        </ButtonLink>
      </Panel>
    </FlowLayout>
  );
}
