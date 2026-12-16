"use client";

import { useMissionStore } from "@/game/store/mission-store";
import { windFromDeg, windFromLabel } from "@/game/physics/wind";

const f1 = (n: number) => n.toFixed(1);
const f2 = (n: number) => n.toFixed(2);

/** Ballistics debug panel, toggled with the backquote key. */
export function DebugOverlay() {
  const on = useMissionStore((s) => s.debugOverlay);
  const hud = useMissionStore((s) => s.hud);
  const shot = useMissionStore((s) => s.lastShot);
  const ammo = useMissionStore((s) => s.ammo);
  if (!on) return null;

  const from = windFromDeg({ x: hud.windX, z: hud.windZ });
  const rows: [string, string][] = [
    ["Wind", `${f1(hud.windSpeed)} m/s from ${windFromLabel(from)} (${Math.round(from)}°)`],
    ["Wind vec", `x ${f2(hud.windX)}  z ${f2(hud.windZ)}${hud.gusting ? "  gusting" : ""}`],
    ["Ammo", `${ammo}`],
  ];
  if (shot) {
    const hit = typeof shot.hit === "string" ? shot.hit : `${shot.hit.id} (${shot.hit.zone})`;
    rows.push(
      ["Shot", `#${shot.index + 1} · ${hit}`],
      ["Range", `${f1(shot.distanceM)} m`],
      ["Flight", `${f2(shot.flightTimeS)} s @ ${Math.round(shot.muzzleVelocity)} m/s`],
      ["Drop", `${f2(shot.dropM)} m · ${f1(shot.dropMil)} mil`],
      [
        "Drift",
        `${f2(Math.abs(shot.driftM))} m ${shot.driftM >= 0 ? "R" : "L"} · ${f1(Math.abs(shot.driftMil))} mil`,
      ],
    );
  }

  return (
    <section
      aria-label="Ballistics debug"
      className="pointer-events-none absolute top-[640px] left-[330px] flex flex-col gap-1 rounded-md border border-line bg-surface/90 p-3"
    >
      <h2 className="type-label text-accent">Debug · ` to hide</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 type-mono text-ink">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-ink-muted">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
