"use client";

import { ButtonLink } from "@/components/ui/button-link";
import { Chip } from "@/components/ui/chip";
import { ItemCard } from "@/components/ui/item-card";
import { Panel } from "@/components/ui/panel";
import { StatBar } from "@/components/ui/stat-bar";
import { OPERATORS, getOperator } from "@/game/data/operators";
import type { OperatorAttributes } from "@/game/data/types";
import { useProfileSummary } from "@/game/store/use-profile-summary";
import { useSelectionStore } from "@/game/store/selection-store";
import { FlowLayout } from "./flow-layout";

const ATTRIBUTE_LABELS: { key: keyof OperatorAttributes; label: string }[] = [
  { key: "steadiness", label: "Steadiness" },
  { key: "stamina", label: "Stamina" },
  { key: "stealth", label: "Stealth" },
  { key: "focus", label: "Focus" },
  { key: "calculation", label: "Calculation" },
];

/** Figma 03 Operator Select (6:272). */
export function OperatorSelectScreen() {
  const operatorId = useSelectionStore((s) => s.operatorId);
  const setOperator = useSelectionStore((s) => s.setOperator);
  const { level, skillPoints } = useProfileSummary();
  const op = getOperator(operatorId);

  return (
    <FlowLayout step="operator" columns="grid-cols-[1fr_520px]">
      <section className="flex min-w-0 flex-col gap-4" aria-labelledby="operator-heading">
        <h1 id="operator-heading" className="type-heading">
          SELECT OPERATOR
        </h1>
        <div className="grid grid-cols-2 gap-4">
          {OPERATORS.map((o) => (
            <ItemCard
              key={o.id}
              tag={o.tag}
              title={o.name}
              subtitle={o.description}
              selected={o.id === operatorId}
              locked={o.locked}
              onSelect={() => setOperator(o.id)}
            />
          ))}
        </div>
        <Panel className="flex-1 gap-3">
          <h2 className="type-label text-ink-muted">Background</h2>
          <p className="max-w-[640px]">{op.background}</p>
          <h2 className="type-label text-ink-muted">Starting perks</h2>
          <div className="flex flex-wrap gap-2">
            {op.perks.map((p) => (
              <Chip key={p}>{p}</Chip>
            ))}
          </div>
        </Panel>
      </section>

      <Panel as="aside" aria-label={`${op.name} details`}>
        <h2 className="type-heading text-accent uppercase">{op.name}</h2>
        <p className="text-ink-muted">{`Passive: ${op.passive.name} — ${op.passive.description}`}</p>
        <h3 className="type-label text-ink-muted">Attributes</h3>
        {ATTRIBUTE_LABELS.map(({ key, label }) => (
          <StatBar key={key} label={label} value={op.attributes[key]} />
        ))}
        <p className="type-mono whitespace-pre">{`LEVEL ${level}  ·  SKILL POINTS: ${skillPoints}`}</p>
        <ButtonLink href="/play/loadout" className="mt-auto w-full">
          Continue to loadout
        </ButtonLink>
      </Panel>
    </FlowLayout>
  );
}
