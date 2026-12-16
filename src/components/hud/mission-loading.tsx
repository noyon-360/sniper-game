/** Shown while the 3D bundle downloads and the scene builds. */
export function MissionLoading() {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center bg-canvas"
      role="status"
      aria-live="polite"
    >
      <div className="flex w-[320px] flex-col items-center gap-4 text-center">
        <span className="type-label text-accent">Overwatch Ghost</span>
        <p className="type-title">Moving into position…</p>
        <div className="h-1 w-full overflow-hidden rounded-sm bg-raised">
          <div className="h-full w-1/3 animate-[loading-slide_1.2s_ease-in-out_infinite] bg-accent" />
        </div>
        <p className="type-label text-ink-muted">Loading area</p>
      </div>
    </div>
  );
}
