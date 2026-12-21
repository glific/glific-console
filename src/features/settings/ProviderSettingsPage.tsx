import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { currentAppUrl } from "@/lib/backend";
import { useProviderCredential, useProviderSettings } from "./api";
import { ProviderForm } from "./ProviderForm";
import { providerFields } from "./provider-fields";

export function ProviderSettingsPage() {
  const { t } = useTranslation();
  const shortcode = useParams().shortcode ?? "";
  const provider = useProviderSettings(shortcode);
  const credential = useProviderCredential(shortcode);
  const fields = useMemo(
    () => (provider.data ? providerFields(shortcode, provider.data.keys, provider.data.secrets) : []),
    [provider.data, shortcode],
  );

  if (provider.isSuccess && !provider.data) {
    return <ErrorState title={t("settings.providers.notFound")} description={t("settings.providers.notFoundHint")} />;
  }
  if (provider.isError || credential.isError) {
    return (
      <ErrorState
        title={t("settings.providers.loadError")}
        onRetry={() => {
          void provider.refetch();
          void credential.refetch();
        }}
      />
    );
  }
  if (!provider.data || credential.isPending) {
    return (
      <div aria-busy="true" className="flex flex-col gap-stack">
        <span className="sr-only">{t("common.loading")}</span>
        <Skeleton className="h-6 w-56" />
        {["active", "first", "second"].map((row) => (
          <div key={row} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }

  const name = provider.data.name ?? shortcode;
  // File uploads aren't rebuilt here yet; a form without them would save half the settings.
  if (fields.some((field) => field.upload && !field.hidden)) {
    return (
      <EmptyState
        title={t("settings.providers.currentApp.title", { name })}
        description={t("settings.providers.currentApp.description")}
        action={
          <Button variant="outline" asChild>
            <a href={currentAppUrl(`/settings/${shortcode}`)}>{t("settings.providers.currentApp.open")}</a>
          </Button>
        }
      />
    );
  }

  const stored = credential.data;
  return (
    <ProviderForm
      // Remount on another provider, or once a first save creates the credential, so the defaults follow it.
      key={`${shortcode}:${stored?.id ?? "new"}`}
      shortcode={shortcode}
      name={name}
      fields={fields}
      credential={stored}
    />
  );
}
