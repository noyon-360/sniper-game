import { HudCard } from "./hud-card";

/** Figma Environment Card (8:269). Static for the mission. */
export function ConditionsCard({
  temperatureC,
  humidityPct,
  fog,
  className,
}: {
  temperatureC: number;
  humidityPct: number;
  fog: string;
  className?: string;
}) {
  return (
    <HudCard label="Conditions" className={className}>
      <p className="type-mono whitespace-pre-wrap text-ink uppercase">
        {`${temperatureC}°C  ·  Humid ${humidityPct}%  ·  ${fog}`}
      </p>
    </HudCard>
  );
}
