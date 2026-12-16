import { cn } from "@/lib/cn";

const MIL_DOTS = [178, 212, 246, 314, 348, 382];

/** Decorative reticle from the main menu hero (Figma 6:132, 560×560). */
export function ScopeRings({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 560" aria-hidden className={cn("block", className)}>
      <circle cx={280} cy={280} r={279.5} className="fill-none stroke-line" />
      <circle cx={280} cy={280} r={209.5} className="fill-none stroke-line-strong" />
      <circle cx={280} cy={280} r={119} className="fill-none stroke-accent" strokeWidth={2} />
      <rect y={279.5} width={560} height={1} className="fill-line-strong" />
      <rect x={279.5} width={1} height={560} className="fill-line-strong" />
      <circle cx={280} cy={280} r={5} className="fill-accent" />
      {MIL_DOTS.map((cx) => (
        <circle key={cx} cx={cx} cy={280} r={3} className="fill-accent" opacity={0.6} />
      ))}
    </svg>
  );
}
