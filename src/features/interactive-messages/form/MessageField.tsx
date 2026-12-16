import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface MessageFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Characters allowed; the count shows as you type and turns red past it. */
  limit?: number;
  error?: string | undefined;
  /** The default language's text, shown above the box to translate from. */
  reference?: string | undefined;
  required?: boolean;
  multiline?: boolean;
  placeholder?: string;
  hint?: string;
  className?: string;
}

export function MessageField({
  label,
  value,
  onChange,
  limit,
  error,
  reference,
  required = false,
  multiline = false,
  placeholder,
  hint,
  className,
}: MessageFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const describedBy = [reference ? `${id}-reference` : null, hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");
  const control = {
    id,
    value,
    placeholder,
    "aria-invalid": Boolean(error),
    "aria-required": required,
    "aria-describedby": describedBy || undefined,
  };
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <div className="flex items-baseline justify-between gap-inline">
        <FieldLabel htmlFor={id}>
          {label}
          {required ? null : (
            <span className="font-normal text-muted-foreground">{t("interactiveMessages.form.optional")}</span>
          )}
        </FieldLabel>
        {limit ? (
          <span
            className={cn(
              "text-caption tabular-nums text-muted-foreground",
              value.length > limit && "text-destructive",
            )}
          >
            {t("interactiveMessages.form.count", { length: value.length, limit })}
          </span>
        ) : null}
      </div>
      {reference ? (
        <p id={`${id}-reference`} className="rounded-md bg-muted px-2 py-1 text-body-sm text-muted-foreground">
          {reference}
        </p>
      ) : null}
      {multiline ? (
        <Textarea {...control} rows={4} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input {...control} onChange={(event) => onChange(event.target.value)} />
      )}
      {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </Field>
  );
}
