import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { InteractiveMessage, Language } from "./api";

/** With more languages than this, the first few show and the rest fold into "+N more". */
const SHOWN = 3;

interface LanguagePillsProps {
  message: InteractiveMessage;
  languages: readonly Language[];
}

/** Each of the organisation's languages; one the message isn't written in yet is marked, since contacts get the default. */
export function LanguagePills({ message, languages }: LanguagePillsProps) {
  const { t } = useTranslation();
  const written = (language: Language) => message.translations.has(language.id);
  const shown = languages.length > SHOWN ? languages.slice(0, SHOWN - 1) : languages;
  const folded = languages.slice(shown.length);
  const labelOf = (language: Language) =>
    written(language) ? language.label : t("interactiveMessages.notWritten", { language: language.label });
  return (
    <ul className="flex flex-wrap gap-1" aria-label={t("interactiveMessages.languages")}>
      {shown.map((language) => (
        <li key={language.id}>
          <Badge
            variant="outline"
            className={written(language) ? undefined : "border-dashed border-warning text-warning"}
            title={labelOf(language)}
          >
            {language.label}
            {written(language) ? null : <span className="sr-only">{t("interactiveMessages.missing")}</span>}
          </Badge>
        </li>
      ))}
      {folded.length > 0 ? (
        <li>
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge
                variant="outline"
                tabIndex={0}
                aria-label={t("interactiveMessages.moreLanguages", {
                  count: folded.length,
                  languages: folded.map(labelOf).join(", "),
                })}
                className={folded.some((language) => !written(language)) ? "border-warning text-warning" : undefined}
              >
                {t("interactiveMessages.more", { count: folded.length })}
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              <ul>
                {folded.map((language) => (
                  <li key={language.id}>{labelOf(language)}</li>
                ))}
              </ul>
            </TooltipContent>
          </Tooltip>
        </li>
      ) : null}
    </ul>
  );
}
