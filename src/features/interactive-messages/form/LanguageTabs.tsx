import { useTranslation } from "react-i18next";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Language } from "../api";

interface LanguageTabsProps {
  languages: readonly Language[];
  value: string;
  onChange: (languageId: string) => void;
  /** Languages with something written, and with an error, each marked. */
  written: ReadonlySet<string>;
  withErrors: ReadonlySet<string>;
}

/** Everything under this is written in the chosen language; the default comes first. */
export function LanguageTabs({ languages, value, onChange, written, withErrors }: LanguageTabsProps) {
  const { t } = useTranslation();
  if (languages.length < 2) return null;
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={value}
      onValueChange={(next) => next && onChange(next)}
      aria-label={t("interactiveMessages.form.languages")}
      className="flex-wrap self-start"
    >
      {languages.map((language) => (
        <ToggleGroupItem key={language.id} value={language.id}>
          {language.label}
          {withErrors.has(language.id) ? (
            <span
              role="img"
              aria-label={t("interactiveMessages.form.hasErrors")}
              className="size-1.5 rounded-full bg-destructive"
            />
          ) : written.has(language.id) ? null : (
            <span
              role="img"
              aria-label={t("interactiveMessages.missing")}
              className="size-1.5 rounded-full bg-warning"
            />
          )}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
