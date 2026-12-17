import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMessageTags } from "../api";

const NONE = "none";

export function TagField({ value, onChange }: { value: string | null; onChange: (tagId: string | null) => void }) {
  const { t } = useTranslation();
  const id = useId();
  const tags = useMessageTags().data ?? [];
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {t("interactiveMessages.form.tag")}
        <span className="font-normal text-muted-foreground">{t("interactiveMessages.form.optional")}</span>
      </FieldLabel>
      <Select value={value ?? NONE} onValueChange={(next) => onChange(next === NONE ? null : next)}>
        <SelectTrigger id={id} aria-describedby={`${id}-hint`} className="w-full sm:w-60">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{t("interactiveMessages.form.noTag")}</SelectItem>
          {tags.map((tag) => (
            <SelectItem key={tag.id} value={tag.id}>
              {tag.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription id={`${id}-hint`}>{t("interactiveMessages.form.tagHint")}</FieldDescription>
    </Field>
  );
}
