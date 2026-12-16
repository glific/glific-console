import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { formatScore, MAX_SCORE, scoreBadgeVariant, scoreBand } from "./scores";

/** An evaluation score out of 5 with its band: Good, Could improve or Needs improvement. */
export function ScoreBadge({ score }: { score: number | null }) {
  const { t } = useTranslation();
  if (score == null) return <Badge variant="neutral">{t("assistants.score.none")}</Badge>;
  const band = scoreBand(score);
  return (
    <Badge variant={scoreBadgeVariant[band]}>
      {t("assistants.score.value", { score: formatScore(score), max: MAX_SCORE, band: t(`assistants.score.${band}`) })}
    </Badge>
  );
}
