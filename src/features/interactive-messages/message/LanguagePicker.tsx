import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { InteractiveMessage, Language } from "../api";

interface LanguagePickerProps {
  message: InteractiveMessage;
  languages: readonly Language[];
  value: string | null;
  onChange: (languageId: string) => void;
  /** Opens the form on a language the message isn't written in yet. */
  onWrite: (languageId: string) => void;
}

/** Picking a language shows the preview in it; one not written yet says so, with Write it. */
export function LanguagePicker({ message, languages, value, onChange, onWrite }: LanguagePickerProps) {
  const { t } = useTranslation();
  const selected = languages.find((language) => language.id === value);
  const missing = selected && !message.translations.has(selected.id);
  return (
    <div className="flex flex-col gap-2">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={value ?? ""}
        onValueChange={(next) => next && onChange(next)}
        aria-label={t("interactiveMessages.message.previewIn")}
        className="flex-wrap"
      >
        {languages.map((language) => (
          <ToggleGroupItem key={language.id} value={language.id}>
            {language.label}
            {message.translations.has(language.id) ? null : (
              <span role="img" className="text-warning" aria-label={t("interactiveMessages.missing")}>
                •
              </span>
            )}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {missing ? (
        <p className="flex flex-wrap items-center gap-inline text-body-sm text-warning">
          {t("interactiveMessages.message.notWrittenFallback", { language: selected.label })}
          <Button variant="link" size="sm" className="px-0" onClick={() => onWrite(selected.id)}>
            {t("interactiveMessages.message.write")}
          </Button>
        </p>
      ) : null}
    </div>
  );
}
