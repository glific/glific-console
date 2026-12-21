import { PlusIcon, XIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { type LanguageText, LIMITS } from "./form-state";
import { MessageField } from "./MessageField";
import { RequiredMark } from "./RequiredMark";
import type { FormErrors } from "./validate";

interface QuickReplyFieldsProps {
  text: LanguageText;
  /** The default language's text, when translating: the buttons can then only be reworded, not added or removed. */
  reference: LanguageText | null;
  errors: FormErrors;
  prefix: string;
  onChange: (text: LanguageText) => void;
}

export function QuickReplyFields({ text, reference, errors, prefix, onChange }: QuickReplyFieldsProps) {
  const { t } = useTranslation();
  const setButton = (index: number, value: string) =>
    onChange({ ...text, buttons: text.buttons.map((button, i) => (i === index ? value : button)) });
  return (
    <FieldSet className="gap-2.5">
      <FieldLegend variant="label" className="mb-1 font-semibold">
        {t("interactiveMessages.form.buttons")}
        <RequiredMark inline />
        <span className="font-normal text-muted-foreground">
          {t("interactiveMessages.form.buttonsHint", {
            count: text.buttons.length,
            max: LIMITS.buttons,
            limit: LIMITS.button,
          })}
        </span>
      </FieldLegend>
      {text.buttons.map((button, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: buttons have no identity of their own
        <div key={index} className="flex items-end gap-inline">
          <MessageField
            className="flex-1"
            label={t("interactiveMessages.form.button", { number: index + 1 })}
            hideLabel={!reference}
            placeholder={t("interactiveMessages.form.button", { number: index + 1 })}
            value={button}
            onChange={(value) => setButton(index, value)}
            limit={LIMITS.button}
            required
            reference={reference?.buttons[index]}
            error={errors[`${prefix}.buttons.${index}`]}
          />
          {!reference && text.buttons.length > 1 ? (
            <IconButton
              type="button"
              icon={XIcon}
              label={t("interactiveMessages.form.removeButton", { number: index + 1 })}
              onClick={() => onChange({ ...text, buttons: text.buttons.filter((_, i) => i !== index) })}
            />
          ) : null}
        </div>
      ))}
      {!reference && text.buttons.length < LIMITS.buttons ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mt-1 self-start"
          onClick={() => onChange({ ...text, buttons: [...text.buttons, ""] })}
        >
          <PlusIcon aria-hidden="true" />
          {t("interactiveMessages.form.addButton")}
        </Button>
      ) : null}
    </FieldSet>
  );
}
