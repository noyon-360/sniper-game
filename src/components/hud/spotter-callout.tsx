import { cn } from "@/lib/cn";

/** Figma Spotter Callout (8:299). */
export function SpotterCallout({ text, className }: { text: string; className?: string }) {
  return (
    <section
      aria-live="polite"
      aria-label="Spotter"
      className={cn(
        "flex w-[380px] flex-col gap-2 rounded-lg border border-accent bg-accent-dim p-4",
        className,
      )}
    >
      <h2 className="type-label text-accent">Spotter</h2>
      <p className="text-ink">{text}</p>
    </section>
  );
}
