import { useTranslation } from "react-i18next";

export function UnsavedDot() {
  const { t } = useTranslation();
  return <span role="img" aria-label={t("assistants.unsaved.tab")} className="size-1.5 rounded-full bg-warning" />;
}
