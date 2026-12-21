import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMessageTags } from "../api";

export function TagField({ value, onChange }: { value: string | null; onChange: (tagId: string | null) => void }) {
  const { t } = useTranslation();
  const id = useId();
  const tags = useMessageTags().data ?? [];
  return (
    <Field>
      <FieldLabel htmlFor={id} className="sr-only">
        {t("interactiveMessages.form.tag")}
      </FieldLabel>
      <Select value={value ?? ""} onValueChange={(next) => onChange(next || null)}>
        <SelectTrigger id={id} aria-describedby={`${id}-hint`} className="w-full">
          <SelectValue placeholder={t("interactiveMessages.form.pickTag")} />
        </SelectTrigger>
        <SelectContent>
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
