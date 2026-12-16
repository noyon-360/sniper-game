import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Chip } from "@/components/ui/chip";
import { ItemCard } from "@/components/ui/item-card";
import { Panel } from "@/components/ui/panel";
import { StatBar } from "@/components/ui/stat-bar";
import { TopBar } from "@/components/ui/top-bar";
import { ItemCardDemo } from "./item-card-demo";
import { StatBarDemo } from "./stat-bar-demo";

export const metadata: Metadata = {
  title: "UI kit · Overwatch Ghost",
  robots: { index: false, follow: false },
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="type-label text-ink-muted">{title}</h2>
      {children}
    </section>
  );
}

const SWATCHES = [
  "bg-canvas",
  "bg-surface",
  "bg-raised",
  "bg-line",
  "bg-line-strong",
  "bg-ink",
  "bg-ink-muted",
  "bg-accent",
  "bg-accent-dim",
  "bg-success",
  "bg-danger",
  "bg-info",
];

/** Hidden component showcase (not linked from the app). Compare with Figma "Components". */
export default function DevUiPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar step="loadout" level={12} cash={4250} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-8 py-12">
        <h1 className="type-heading">UI KIT</h1>

        <Section title="Typography">
          <p className="type-display">DISPLAY 72</p>
          <p className="type-heading">HEADING 36</p>
          <p className="type-title">Title 22</p>
          <p className="type-body">Body 15 — Read the wind. Hold your breath.</p>
          <p className="type-label text-ink-muted">Label 12</p>
          <p className="type-button">Button 18</p>
          <p className="type-mono">MONO 14 · 640 m · 04:32</p>
        </Section>

        <Section title="Colour tokens">
          <div className="grid grid-cols-6 gap-3">
            {SWATCHES.map((s) => (
              <div key={s} className="flex flex-col gap-1">
                <div className={`h-12 rounded-md border border-line ${s}`} />
                <span className="type-mono text-ink-muted">{s.replace("bg-", "")}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Button">
          <div className="flex flex-wrap items-center gap-4">
            <Button>Start mission</Button>
            <Button variant="secondary">Loadout</Button>
            <Button variant="ghost">Main menu</Button>
            <Button disabled>Disabled</Button>
            <ButtonLink href="/" variant="secondary">
              Link as button
            </ButtonLink>
          </div>
        </Section>

        <Section title="Chip">
          <div className="flex flex-wrap gap-2">
            <Chip>Light snow</Chip>
            <Chip>Wind 6 m/s</Chip>
            <Chip>Fog low</Chip>
            <Chip tone="muted">Locked</Chip>
            <Chip tone="muted">Soon</Chip>
          </div>
        </Section>

        <Section title="ItemCard (static: unselected / selected / locked)">
          <div className="grid grid-cols-3 gap-4">
            <ItemCard
              tag="Tag"
              title="Item name"
              subtitle="Short description of the item goes here."
            />
            <ItemCard
              tag="Tag"
              title="Item name"
              subtitle="Short description of the item goes here."
              selected
            />
            <ItemCard
              tag="Hot · Dry"
              title="Desert Ridge"
              subtitle="Long sightlines, mirage heat shimmer."
              locked
            />
          </div>
          <p className="type-label text-ink-muted">Interactive</p>
          <ItemCardDemo />
        </Section>

        <Section title="StatBar (levels 5–100)">
          <div className="grid grid-cols-5 gap-4">
            {[5, 20, 35, 50, 65, 80, 95, 100, 0, 72].map((v, i) => (
              <StatBar key={i} label="Steadiness" value={v} />
            ))}
          </div>
          <p className="type-label text-ink-muted">Animated</p>
          <StatBarDemo />
        </Section>

        <Section title="Panel">
          <Panel as="section" className="max-w-md">
            <h3 className="type-heading text-accent">FROZEN FOREST</h3>
            <p className="text-ink-muted">
              Cold, quiet and unforgiving. Snow glare and breath vapour punish careless setups.
            </p>
            <span className="type-label text-ink-muted">Conditions</span>
            <StatBar label="Wind strength" value={55} display="Medium" />
            <StatBar label="Cold effect" value={80} display="High" />
            <Button className="w-full">Continue to operator</Button>
          </Panel>
        </Section>

        <Section title="TopBar (no step)">
          <TopBar level={13} cash={5450} />
        </Section>
      </main>
    </div>
  );
}
