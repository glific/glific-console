import { asNumber, field, parseJson } from "./json";

export const MAX_SCORE = 5;

export type ScoreBand = "good" | "okay" | "bad";

export function scoreBand(score: number): ScoreBand {
  if (score >= 4) return "good";
  if (score >= 2) return "okay";
  return "bad";
}

export const scoreBadgeVariant = { good: "success", okay: "warning", bad: "danger" } as const;

/** An assistant's `lastEvaluationSummary` is stored flattened, so `overall_score` sits at the top level. */
export const parseAssistantHealth = (raw: unknown): number | null => asNumber(field(parseJson(raw), "overall_score"));

export const formatScore = (score: number) => (Number.isInteger(score) ? score.toFixed(1) : String(score));
