import { useTranslation } from "react-i18next";
import type { ModelConfig } from "../models";

/** One line for the model and its settings: "gpt-4o · medium reasoning · temperature 0.2". */
export function useModelSummary(config: ModelConfig): string {
  const { t } = useTranslation();
  return [
    config.model,
    config.effort ? t("assistants.instructions.summary.effort", { effort: config.effort }) : null,
    config.temperature ? t("assistants.instructions.summary.temperature", { temperature: config.temperature }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
