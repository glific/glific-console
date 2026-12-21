import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useProviderSettings } from "./api";
import { ProviderForm } from "./ProviderForm";

/** An integration's settings, built from the fields its provider declares, as the current app does. */
export function ProviderPage({ shortcode }: { shortcode: string }) {
  const { t } = useTranslation();
  const settings = useProviderSettings(shortcode);

  if (settings.isError) {
    return (
      <ErrorState className="max-w-2xl" title={t("providers.loadError")} onRetry={() => void settings.refetch()} />
    );
  }
  if (settings.isPending) {
    return (
      <div aria-busy="true" className="flex max-w-2xl flex-col gap-stack">
        <span className="sr-only">{t("common.loading")}</span>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    );
  }
  return (
    <ProviderForm
      // Start again from what the backend holds once a credential first appears.
      key={settings.data.credential?.id ?? "new"}
      shortcode={shortcode}
      settings={settings.data}
    />
  );
}
