import { MAX_LEVEL, RANKS } from "@/game/data/progression";
import { levelProgress, rankForLevel, skillPointsAvailable } from "@/game/systems/progression";
import { useProfileStore } from "./profile-store";

/** Derived, display-ready profile values. */
export function useProfileSummary() {
  const xp = useProfileStore((s) => s.xp);
  const cash = useProfileStore((s) => s.cash);
  const spent = useProfileStore((s) => s.skillPointsSpent);
  const progress = levelProgress(xp, MAX_LEVEL);
  return {
    ...progress,
    cash,
    rank: rankForLevel(progress.level, RANKS).title,
    skillPoints: skillPointsAvailable(progress.level, spent),
  };
}
