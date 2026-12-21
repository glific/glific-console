import { useTranslation } from "react-i18next";
import { type MessageContent, type MessageType, optionCount } from "./content";

/** "Reply buttons", "Location request", or "List · 4 options", so a list's size shows without opening it. */
export function TypeLabel({ type, content }: { type: MessageType; content: MessageContent | null }) {
  const { t } = useTranslation();
  if (type !== "LIST") return <>{t(`interactiveMessages.types.${type}`)}</>;
  return <>{t("interactiveMessages.listWithOptions", { count: optionCount(content) })}</>;
}
