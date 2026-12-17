import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { Language } from "../api";

interface LanguageTabsProps {
  languages: readonly Language[];
  value: string;
  onChange: (languageId: string) => void;
  /** Languages with something written, and with an error, each marked. */
  written: ReadonlySet<string>;
  withErrors: ReadonlySet<string>;
  /** What's written in the chosen language. */
  children: ReactNode;
}

/** Everything inside is written in the chosen language; the default comes first. */
export function LanguageTabs({ languages, value, onChange, written, withErrors, children }: LanguageTabsProps) {
  const { t } = useTranslation();
  if (languages.length < 2) return <>{children}</>;
  return (
    <Tabs value={value} onValueChange={onChange} className="gap-section">
      <TabsList
        variant="line"
        aria-label={t("interactiveMessages.form.languages")}
        className="sticky top-0 z-10 w-full justify-start border-b bg-popover"
      >
        {languages.map((language) => {
          const status = withErrors.has(language.id) ? "error" : written.has(language.id) ? "written" : "missing";
          return (
            <TabsTrigger key={language.id} value={language.id} className="flex-none px-2">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  status === "error" && "bg-destructive",
                  status === "written" && "bg-muted-foreground/40",
                  status === "missing" && "bg-warning",
                )}
              />
              {language.label}
              {status === "written" ? null : (
                <span className="sr-only">
                  {status === "error" ? t("interactiveMessages.form.hasErrors") : t("interactiveMessages.missing")}
                </span>
              )}
            </TabsTrigger>
          );
        })}
      </TabsList>
      <TabsContent value={value} className="flex flex-col gap-section">
        {children}
      </TabsContent>
    </Tabs>
  );
}
