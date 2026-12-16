import type { MissionResult } from "@/game/data/types";

const X0 = 40;
const X1 = 565;
const Y = 59;
/** Vertical exaggeration so the (tiny) drop arc is visible. */
const Y_SCALE = 30;

/** Side view of the bullet path (Figma "Replay Preview" 9:252). */
export function ShotReplay({ replay }: { replay: MissionResult["replay"] }) {
  const points = replay.path.map((p) => `${X0 + p.x * (X1 - X0)},${Y - p.y * Y_SCALE}`).join(" ");
  return (
    <div className="h-[120px] overflow-hidden rounded-md bg-raised">
      <svg
        viewBox="0 0 600 120"
        preserveAspectRatio="xMinYMid meet"
        className="block h-full w-full"
        role="img"
        aria-label={`Bullet path, flight time ${replay.flightTimeS.toFixed(2)} seconds`}
      >
        <polyline
          points={points}
          className="fill-none stroke-accent"
          strokeWidth={2}
          opacity={0.8}
        />
        <circle cx={X0} cy={Y} r={7} className="fill-accent" />
        <circle cx={X1} cy={Y} r={12} className="fill-none stroke-danger" strokeWidth={2} />
      </svg>
    </div>
  );
}
