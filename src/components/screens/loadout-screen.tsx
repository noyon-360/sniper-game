"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { Chip } from "@/components/ui/chip";
import { ItemCard } from "@/components/ui/item-card";
import { Panel } from "@/components/ui/panel";
import { RifleSchematic } from "@/components/ui/rifle-schematic";
import { StatBar } from "@/components/ui/stat-bar";
import { PART_SLOTS, partsForSlot, resolveParts } from "@/game/data/parts";
import { BASE_RIFLE_STATS } from "@/game/data/progression";
import { TOOLS } from "@/game/data/tools";
import type { PartSlot, RifleStatKey } from "@/game/data/types";
import { useLoadoutStore } from "@/game/store/loadout-store";
import { useProfileStore } from "@/game/store/profile-store";
import { useProfileSummary } from "@/game/store/use-profile-summary";
import { computeRifleStats, isPartUnlocked, modSummary } from "@/game/systems/loadout-stats";
import { cn } from "@/lib/cn";
import { formatCash } from "@/lib/format";
import { FlowLayout } from "./flow-layout";

const STAT_LABELS: { key: RifleStatKey; label: string }[] = [
  { key: "damage", label: "Damage" },
  { key: "accuracy", label: "Accuracy" },
  { key: "range", label: "Effective range" },
  { key: "stability", label: "Stability" },
  { key: "noise", label: "Noise (lower is better)" },
  { key: "weight", label: "Weight" },
];

/** Figma 04 Loadout Builder (7:119). */
export function LoadoutScreen() {
  const partIds = useLoadoutStore((s) => s.parts);
  const tools = useLoadoutStore((s) => s.tools);
  const setPart = useLoadoutStore((s) => s.setPart);
  const toggleTool = useLoadoutStore((s) => s.toggleTool);
  const { level, cash } = useProfileSummary();
  const owned = useProfileStore((s) => s.ownedPartIds);
  const [slot, setSlot] = useState<PartSlot>("scope");

  const equipped = resolveParts(partIds);
  const stats = computeRifleStats(BASE_RIFLE_STATS, Object.values(equipped));
  const dimmed = PART_SLOTS.filter(({ slot: s }) => equipped[s].hiddenInSchematic).map(
    (p) => p.slot,
  );
  const slotLabel = PART_SLOTS.find((p) => p.slot === slot)?.label ?? slot;

  return (
    <FlowLayout
      step="loadout"
      columns="grid-cols-[300px_1fr_360px] min-[1440px]:grid-cols-[340px_1fr_400px]"
      className="gap-6"
    >
      <section className="flex flex-col gap-2" aria-labelledby="parts-heading">
        <h1 id="parts-heading" className="type-heading">
          RIFLE PARTS
        </h1>
        {PART_SLOTS.map(({ slot: s, label }) => {
          const active = s === slot;
          const part = equipped[s];
          return (
            <button
              key={s}
              type="button"
              aria-pressed={active}
              onClick={() => setSlot(s)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 text-left transition-colors",
                active
                  ? "border-accent bg-accent-dim"
                  : "border-line bg-surface hover:border-line-strong",
              )}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className={cn("type-label", active ? "text-accent" : "text-ink-muted")}>
                  {label}
                </span>
                <span className="truncate type-title">{part.name}</span>
              </span>
              <span
                className={cn(
                  "type-mono whitespace-nowrap",
                  active ? "text-accent" : "text-ink-muted",
                )}
              >
                {modSummary(part.mods)}
              </span>
            </button>
          );
        })}
      </section>

      <section className="flex min-w-0 flex-col gap-4" aria-label={`${slotLabel} options`}>
        <RifleSchematic
          selected={slot}
          dimmed={dimmed}
          onSelect={setSlot}
          className="h-[380px] shrink-0"
        />
        <h2 className="type-label text-ink-muted">{`${slotLabel} options`}</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
          {partsForSlot(slot).map((p) => {
            const isEquipped = equipped[slot].id === p.id;
            const unlocked = isPartUnlocked(p, level);
            const isOwned = owned.includes(p.id);
            const affordable = cash >= p.cost;
            const status = isEquipped
              ? "Equipped"
              : isOwned
                ? "Owned"
                : `Buy ${formatCash(p.cost)}`;
            const note = !unlocked
              ? ` Unlocks at level ${p.unlockLevel}.`
              : !isOwned && !affordable
                ? ` Need ${formatCash(p.cost - cash)} more.`
                : "";
            return (
              <ItemCard
                key={p.id}
                tag={`${p.tag} · ${status}`}
                title={p.name}
                subtitle={`${p.description}${note}`}
                selected={isEquipped}
                locked={!unlocked || (!isOwned && !affordable)}
                onSelect={() => {
                  // Buying equips the part straight away.
                  if (isOwned || useProfileStore.getState().buyPart(p.id)) setPart(slot, p.id);
                }}
              />
            );
          })}
        </div>
      </section>

      <Panel as="aside" aria-label="Rifle stats">
        <h2 className="type-heading text-accent">RIFLE STATS</h2>
        {STAT_LABELS.map(({ key, label }) => (
          <StatBar key={key} label={label} value={stats[key]} />
        ))}
        <h3 className="type-label text-ink-muted">Tools</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Tools">
          {TOOLS.map((t) => {
            const on = tools.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                title={t.description}
                onClick={() => toggleTool(t.id)}
                className="cursor-pointer rounded-sm"
              >
                <Chip tone={on ? "accent" : "muted"}>{t.name}</Chip>
              </button>
            );
          })}
        </div>
        <ButtonLink href="/play/briefing" className="mt-auto w-full">
          Continue to briefing
        </ButtonLink>
      </Panel>
    </FlowLayout>
  );
}
