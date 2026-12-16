/** Label + right-aligned value row (Figma "Stat Row" 9:226). */
export function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="type-mono text-ink">{value}</dd>
    </div>
  );
}
