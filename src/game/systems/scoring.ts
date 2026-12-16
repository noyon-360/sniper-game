/** XP, cash and rating for a finished mission (MVP_PROMPT §6.11). Pure. */

export type Rating = "S" | "A" | "B" | "C";

export interface ScoreInput {
  success: boolean;
  reward: { xp: number; cash: number };
  /** Final detection, 0–100. */
  detection: number;
  markedCorrect: boolean;
  timeUsedS: number;
  firstShotHit: boolean;
}

export interface ScoreLine {
  label: string;
  xp: number;
}

export interface Score {
  lines: ScoreLine[];
  xp: number;
  cash: number;
  rating: Rating;
}

export const FAILURE_XP = 50;
export const BONUS = {
  undetected: 300,
  marked: 150,
  under2min: 200,
  under3min: 100,
  firstShot: 100,
} as const;
const UNDETECTED_BELOW = 30;

export function ratingFor(xp: number): Rating {
  if (xp >= 1000) return "S";
  if (xp >= 800) return "A";
  if (xp >= 600) return "B";
  return "C";
}

export function computeScore(i: ScoreInput): Score {
  if (!i.success) {
    return {
      lines: [{ label: "Consolation", xp: FAILURE_XP }],
      xp: FAILURE_XP,
      cash: 0,
      rating: "C",
    };
  }
  const lines: ScoreLine[] = [{ label: "Target eliminated", xp: i.reward.xp }];
  if (i.detection < UNDETECTED_BELOW) lines.push({ label: "Undetected", xp: BONUS.undetected });
  if (i.markedCorrect) lines.push({ label: "Target marked", xp: BONUS.marked });
  if (i.timeUsedS < 120) lines.push({ label: "Under 2:00", xp: BONUS.under2min });
  else if (i.timeUsedS < 180) lines.push({ label: "Under 3:00", xp: BONUS.under3min });
  if (i.firstShotHit) lines.push({ label: "First-shot hit", xp: BONUS.firstShot });
  const xp = lines.reduce((s, l) => s + l.xp, 0);
  return { lines, xp, cash: i.reward.cash, rating: ratingFor(xp) };
}
