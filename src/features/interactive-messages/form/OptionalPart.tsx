import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

/** One added part of the Optional section, with a way to take it out again where `onRemove` is given. */
export function OptionalPart({
  title,
  onRemove,
  children,
}: {
  title: string;
  onRemove?: (() => void) | undefined;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <section aria-label={title} className="flex flex-col gap-stack">
      <div className="flex items-center justify-between gap-inline">
        <h4 className="font-semibold">{title}</h4>
        {onRemove ? (
          <Button
            type="button"
            variant="link"
            size="sm"
            aria-label={t("interactiveMessages.form.remove", { part: title })}
            onClick={onRemove}
          >
            {t("interactiveMessages.form.removeShort")}
          </Button>
        ) : null}
      </div>
      {children}
    </section>
  );
}
