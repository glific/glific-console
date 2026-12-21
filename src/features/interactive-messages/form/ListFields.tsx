import { PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import type { ListSection } from "../content";
import { type LanguageText, LIMITS } from "./form-state";
import { MessageField } from "./MessageField";
import type { FormErrors } from "./validate";

interface ListFieldsProps {
  text: LanguageText;
  /** The default language's text, when translating: sections and options can then only be reworded. */
  reference: LanguageText | null;
  errors: FormErrors;
  prefix: string;
  onChange: (text: LanguageText) => void;
}

const optionTotal = (sections: ListSection[]) => sections.reduce((n, s) => n + s.options.length, 0);

/** The list's button, then its sections and their options: up to 10 options in all, as WhatsApp allows. */
export function ListFields({ text, reference, errors, prefix, onChange }: ListFieldsProps) {
  const { t } = useTranslation();
  const canAdd = !reference && optionTotal(text.sections) < LIMITS.options;
  const setSections = (sections: ListSection[]) => onChange({ ...text, sections });
  const setSection = (index: number, section: ListSection) =>
    setSections(text.sections.map((s, i) => (i === index ? section : s)));

  return (
    <>
      <MessageField
        label={t("interactiveMessages.form.listButton")}
        hint={t("interactiveMessages.form.listButtonHint")}
        value={text.listButton}
        onChange={(listButton) => onChange({ ...text, listButton })}
        limit={LIMITS.listButton}
        required
        reference={reference?.listButton}
        error={errors[`${prefix}.listButton`]}
      />
      {text.sections.map((section, s) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: sections have no identity of their own
        <FieldSet key={s} className="relative rounded-lg bg-muted/50 p-3">
          {/* The legend comes first in the fieldset, so it names the section. */}
          <FieldLegend variant="label">{t("interactiveMessages.form.section", { number: s + 1 })}</FieldLegend>
          {!reference && text.sections.length > 1 ? (
            <IconButton
              type="button"
              icon={Trash2Icon}
              label={t("interactiveMessages.form.removeSection", { number: s + 1 })}
              onClick={() => setSections(text.sections.filter((_, i) => i !== s))}
              className="absolute top-2 right-2"
            />
          ) : null}
          <MessageField
            // Clear of the section's remove button in the corner.
            className={!reference && text.sections.length > 1 ? "[&>div:first-child]:pr-9" : undefined}
            label={t("interactiveMessages.form.sectionTitle")}
            value={section.title}
            onChange={(title) => setSection(s, { ...section, title })}
            limit={LIMITS.sectionTitle}
            required
            reference={reference?.sections[s]?.title}
            error={errors[`${prefix}.sections.${s}.title`]}
          />
          {section.options.map((option, o) => {
            const setOption = (patch: Partial<typeof option>) =>
              setSection(s, {
                ...section,
                options: section.options.map((item, i) => (i === o ? { ...item, ...patch } : item)),
              });
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: options have no identity of their own
              <div key={o} className="flex items-start gap-inline border-t pt-3">
                <div className="flex flex-1 flex-col gap-2">
                  <MessageField
                    label={t("interactiveMessages.form.option", { number: o + 1 })}
                    value={option.title}
                    onChange={(title) => setOption({ title })}
                    limit={LIMITS.optionTitle}
                    required
                    reference={reference?.sections[s]?.options[o]?.title}
                    error={errors[`${prefix}.sections.${s}.options.${o}.title`]}
                  />
                  <MessageField
                    label={t("interactiveMessages.form.optionDescription")}
                    value={option.description}
                    onChange={(description) => setOption({ description })}
                    limit={LIMITS.optionDescription}
                    reference={reference?.sections[s]?.options[o]?.description}
                    error={errors[`${prefix}.sections.${s}.options.${o}.description`]}
                  />
                </div>
                {!reference && section.options.length > 1 ? (
                  <IconButton
                    type="button"
                    icon={XIcon}
                    label={t("interactiveMessages.form.removeOption", { number: o + 1 })}
                    onClick={() => setSection(s, { ...section, options: section.options.filter((_, i) => i !== o) })}
                  />
                ) : null}
              </div>
            );
          })}
          {canAdd ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() =>
                setSection(s, { ...section, options: [...section.options, { title: "", description: "" }] })
              }
            >
              <PlusIcon aria-hidden="true" />
              {t("interactiveMessages.form.addOption")}
            </Button>
          ) : null}
        </FieldSet>
      ))}
      {canAdd ? (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => setSections([...text.sections, { title: "", options: [{ title: "", description: "" }] }])}
        >
          <PlusIcon aria-hidden="true" />
          {t("interactiveMessages.form.addSection")}
        </Button>
      ) : null}
    </>
  );
}
