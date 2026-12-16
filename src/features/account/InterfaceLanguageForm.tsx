import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod/mini";
import { FormActions, FormField, FormSection, useZodForm } from "@/components/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguageSwitch } from "@/features/language/use-language-switch";

export function InterfaceLanguageForm({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const { t } = useTranslation();
  const { languages, current, change } = useLanguageSwitch();
  const schema = useMemo(
    () => z.object({ locale: z.string().check(z.minLength(1, t("account.language.required"))) }),
    [t],
  );
  const form = useZodForm(schema, { locale: current });
  const dirty = form.formState.isDirty && !form.formState.isSubmitting;
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  const submit = form.handleSubmit(async ({ locale }) => {
    await change(locale);
  });

  return (
    <form onSubmit={submit} noValidate>
      <FormSection title={t("account.language.title")}>
        <FormField
          control={form.control}
          name="locale"
          label={t("account.language.label")}
          render={({ field, ...aria }) => (
            <Select value={field.value} onValueChange={field.onChange} disabled={languages.length === 0}>
              <SelectTrigger {...aria} onBlur={field.onBlur} className="w-full">
                <SelectValue placeholder={t("account.language.placeholder")} />
              </SelectTrigger>
              <SelectContent>
                {languages.map((language) => (
                  <SelectItem key={language.id} value={language.locale}>
                    {language.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <FormActions
          variant="inline"
          onCancel={() => form.reset({ locale: current })}
          saving={form.formState.isSubmitting}
          saveDisabled={!form.formState.isDirty}
        />
      </FormSection>
    </form>
  );
}
