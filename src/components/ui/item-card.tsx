import { cn } from "@/lib/cn";

export interface ItemCardProps {
  tag: string;
  title: string;
  subtitle?: string;
  selected?: boolean;
  /** Visible but not selectable (out-of-scope content). */
  locked?: boolean;
  onSelect?: () => void;
  className?: string;
}

/**
 * Figma: ItemCard (2:36). Rendered as a toggle button so the card is
 * keyboard-selectable. The selected 2px border is drawn as 1px border + 1px
 * inset ring, so selecting a card does not shift the layout.
 */
export function ItemCard({
  tag,
  title,
  subtitle,
  selected = false,
  locked = false,
  onSelect,
  className,
}: ItemCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={locked}
      onClick={onSelect}
      className={cn(
        "flex w-full flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors duration-150",
        selected
          ? "border-accent bg-accent-dim shadow-[inset_0_0_0_1px_var(--color-accent)]"
          : "border-line bg-surface hover:border-line-strong",
        locked ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        className,
      )}
    >
      <span className="flex w-full items-center justify-between gap-2">
        <span className={cn("type-label", selected ? "text-accent" : "text-ink-muted")}>{tag}</span>
        {locked ? (
          <span className="type-label text-ink-muted">Locked</span>
        ) : (
          <span
            aria-hidden
            className={cn(
              "size-2.5 shrink-0 rounded-full",
              selected ? "bg-accent" : "bg-line-strong",
            )}
          />
        )}
      </span>
      <span className="type-title text-ink">{title}</span>
      {subtitle && <span className="type-body text-ink-muted">{subtitle}</span>}
    </button>
  );
}
