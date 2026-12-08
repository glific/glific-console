import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FormActions({
  onCancel,
  saving = false,
  saveDisabled = false,
  saveLabel,
  className,
}: {
  onCancel: () => void;
  saving?: boolean;
  saveDisabled?: boolean;
  saveLabel?: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className={cn("flex items-center gap-inline", className)}>
      <Button type="submit" disabled={saving || saveDisabled}>
        {saving ? <Spinner size="sm" label={t("form.saving")} /> : null}
        {saveLabel ?? t("form.save")}
      </Button>
      <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
        {t("form.cancel")}
      </Button>
    </div>
  );
}
