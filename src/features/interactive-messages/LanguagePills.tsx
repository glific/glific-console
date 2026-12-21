import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import type { InteractiveMessage, Language } from "./api";

interface LanguagePillsProps {
  message: InteractiveMessage;
  languages: readonly Language[];
}

/** Each of the organisation's languages; one the message isn't written in yet is marked, since contacts get the default. */
export function LanguagePills({ message, languages }: LanguagePillsProps) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap gap-1" aria-label={t("interactiveMessages.languages")}>
      {languages.map((language) => {
        const written = message.translations.has(language.id);
        return (
          <li key={language.id}>
            <Badge
              variant="outline"
              className={written ? undefined : "border-dashed border-warning text-warning"}
              title={written ? language.label : t("interactiveMessages.notWritten", { language: language.label })}
            >
              {language.label}
              {written ? null : <span className="sr-only">{t("interactiveMessages.missing")}</span>}
            </Badge>
          </li>
        );
      })}
    </ul>
  );
}
