import { CircleAlertIcon } from "lucide-react";
import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { FormattingToolbar } from "./FormattingToolbar";
import { RequiredMark } from "./RequiredMark";
import { useReferenceLanguage } from "./reference-language";

interface MessageFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Characters allowed; the count shows as you type and turns red past it. */
  limit?: number;
  error?: string | undefined;
  /** The default language's text, shown above the box to translate from; empty when it isn't written yet. */
  reference?: string | undefined;
  required?: boolean;
  multiline?: boolean;
  /** Bold, italic and strikethrough, and emoji, for message text. */
  formatting?: boolean;
  placeholder?: string;
  hint?: string;
  /** The label is read out but not shown, where the group's heading already says what this is. */
  hideLabel?: boolean;
  id?: string;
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
  formatting = false,
  placeholder,
  hint,
  hideLabel = false,
  id: givenId,
  className,
}: MessageFieldProps) {
  const { t } = useTranslation();
  const generatedId = useId();
  const id = givenId ?? generatedId;
  const textarea = useRef<HTMLTextAreaElement>(null);
  const referenceLanguage = useReferenceLanguage();
  const translating = reference !== undefined;
  const describedBy = [translating ? `${id}-reference` : null, hint ? `${id}-hint` : null, error ? `${id}-error` : null]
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
  const count = limit ? (
    <span className={cn("text-caption tabular-nums text-muted-foreground", value.length > limit && "text-destructive")}>
      {t("interactiveMessages.form.count", { length: value.length, limit })}
    </span>
  ) : null;
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <div className={cn("flex items-baseline justify-between gap-inline", hideLabel && "sr-only")}>
        <FieldLabel htmlFor={id}>
          {label}
          {required ? <RequiredMark /> : null}
        </FieldLabel>
        {multiline || hideLabel ? null : count}
      </div>
      {translating ? (
        <div id={`${id}-reference`} className="flex flex-col gap-0.5 rounded-md bg-muted px-3 py-2">
          <span className="text-caption font-medium text-muted-foreground">{referenceLanguage}</span>
          <span className="text-body-sm whitespace-pre-wrap">
            {reference || t("interactiveMessages.form.notWrittenYet")}
          </span>
        </div>
      ) : null}
      {multiline ? (
        <InputGroup>
          {formatting ? (
            <InputGroupAddon align="block-start" className="border-b">
              <FormattingToolbar target={textarea} value={value} onChange={onChange} />
            </InputGroupAddon>
          ) : null}
          <InputGroupTextarea {...control} ref={textarea} rows={5} onChange={(event) => onChange(event.target.value)} />
          {count ? (
            <InputGroupAddon align="block-end" className="justify-end">
              {count}
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      ) : hideLabel && count ? (
        <div className="relative">
          <Input {...control} className="pr-14" onChange={(event) => onChange(event.target.value)} />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">{count}</span>
        </div>
      ) : (
        <Input {...control} onChange={(event) => onChange(event.target.value)} />
      )}
      {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
      {error ? (
        <FieldError id={`${id}-error`} className="flex items-start gap-1.5">
          <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </FieldError>
      ) : null}
    </Field>
  );
}
