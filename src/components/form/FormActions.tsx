import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const formActionsVariants = cva("flex items-center gap-inline", {
  variants: {
    variant: {
      sticky: "sticky bottom-0 justify-end border-t bg-background py-stack",
      inline: "",
    },
  },
  defaultVariants: { variant: "sticky" },
});

export function FormActions({
  onCancel,
  saving = false,
  saveDisabled = false,
  saveLabel,
  variant,
  className,
}: {
  onCancel: () => void;
  saving?: boolean;
  saveDisabled?: boolean;
  saveLabel?: ReactNode;
  className?: string;
} & VariantProps<typeof formActionsVariants>) {
  const { t } = useTranslation();
  const cancel = (
    <Button type="button" variant={variant === "inline" ? "secondary" : "outline"} onClick={onCancel} disabled={saving}>
      {t("form.cancel")}
    </Button>
  );
  const save = (
    <Button type="submit" disabled={saving || saveDisabled}>
      {saving ? <Spinner size="sm" label={t("form.saving")} /> : null}
      {saveLabel ?? t("form.save")}
    </Button>
  );
  return (
    <div className={cn(formActionsVariants({ variant }), className)}>
      {variant === "inline" ? (
        <>
          {save}
          {cancel}
        </>
      ) : (
        <>
          {cancel}
          {save}
        </>
      )}
    </div>
  );
}
