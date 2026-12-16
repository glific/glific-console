import { TriangleAlertIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function ModelsUnavailableAlert({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <Alert role="alert">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>{t("assistants.models.unavailable.title")}</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        <p>{t("assistants.models.unavailable.description", { reason: message })}</p>
        <Button size="sm" variant="outline" className="self-start" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
