import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import type { InteractiveMessage, Language } from "../api";

interface LanguagePickerProps {
  message: InteractiveMessage;
  languages: readonly Language[];
  value: string | null;
  onChange: (languageId: string) => void;
  /** Opens the form on a language the message isn't written in yet. */
  onWrite: (languageId: string) => void;
}

/** Each language, one under the other; picking one shows the preview in it, and one not written yet offers Write it. */
export function LanguagePicker({ message, languages, value, onChange, onWrite }: LanguagePickerProps) {
  const { t } = useTranslation();
  return (
    <div className="flex w-full max-w-xs flex-col items-stretch gap-1">
      <ToggleGroup
        type="single"
        orientation="vertical"
        value={value ?? ""}
        onValueChange={(next) => next && onChange(next)}
        aria-label={t("interactiveMessages.message.previewIn")}
        className="w-full flex-col items-stretch"
      >
        {languages.map((language) => {
          const written = message.translations.has(language.id);
          return (
            <ToggleGroupItem
              key={language.id}
              value={language.id}
              size="sm"
              className={cn(
                "w-full justify-start gap-2 font-normal data-[state=on]:font-semibold",
                !written && "text-warning",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full border border-current",
                  language.id === value ? "bg-current" : !written && "border-dashed",
                )}
              />
              {language.label}
              {written ? null : <span>· {t("interactiveMessages.message.notWritten")}</span>}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      {languages
        .filter((language) => language.id === value && !message.translations.has(language.id))
        .map((language) => (
          <p key={language.id} className="flex flex-wrap items-center gap-inline text-body-sm text-muted-foreground">
            {t("interactiveMessages.message.notWrittenFallback", { language: language.label })}
            <Button variant="link" size="sm" className="px-0" onClick={() => onWrite(language.id)}>
              {t("interactiveMessages.message.write")}
            </Button>
          </p>
        ))}
    </div>
  );
}
