import { TacticalMap } from "@/components/ui/tactical-map";
import type { MapLayout } from "@/game/data/types";

/** Tactical map shown while Tab is held. */
export function TabMap({ layout }: { layout: MapLayout }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-canvas/70">
      <section
        aria-label="Tactical map"
        className="flex w-[640px] flex-col gap-3 rounded-lg border border-line bg-surface p-6"
      >
        <h2 className="type-label text-ink-muted">Tactical map · release Tab to close</h2>
        <TacticalMap
          layout={layout}
          label="Tactical map: your ridge position and the target zone on the valley road"
        />
      </section>
    </div>
  );
}
