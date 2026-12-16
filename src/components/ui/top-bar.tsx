import Link from "next/link";
import { cn } from "@/lib/cn";

export type FlowStep = "area" | "operator" | "loadout" | "briefing";

const STEPS: { id: FlowStep; label: string }[] = [
  { id: "area", label: "01 Area" },
  { id: "operator", label: "02 Operator" },
  { id: "loadout", label: "03 Loadout" },
  { id: "briefing", label: "04 Briefing" },
];

const cashFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export interface TopBarProps {
  /** Current step of the mission setup flow; omit to hide the step indicator (e.g. results). */
  step?: FlowStep;
  level: number;
  cash: number;
}

/** Figma: Top Bar (6:159). */
export function TopBar({ step, level, cash }: TopBarProps) {
  return (
    <header className="flex items-center gap-8 border-b border-line bg-surface px-8 py-4">
      <Link href="/" className="type-title whitespace-nowrap text-accent">
        OVERWATCH GHOST
      </Link>
      {step && (
        <nav aria-label="Mission setup steps">
          <ol className="flex gap-6">
            {STEPS.map((s) => (
              <li
                key={s.id}
                aria-current={s.id === step ? "step" : undefined}
                className={cn(
                  "type-label whitespace-nowrap",
                  s.id === step ? "text-accent" : "text-ink-muted",
                )}
              >
                {s.label}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <p className="ml-auto type-mono whitespace-pre text-ink">
        {`LV ${level}  ·  ${cashFormat.format(cash)}`}
      </p>
    </header>
  );
}
