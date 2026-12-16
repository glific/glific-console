import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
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

  const stored = credential.data;
  return (
    <ProviderForm
      // Remount on another provider, or once a first save creates the credential, so the defaults follow it.
      key={`${shortcode}:${stored?.id ?? "new"}`}
      shortcode={shortcode}
      name={provider.data.name ?? shortcode}
      fields={fields}
      credential={
        stored
          ? { id: stored.id ?? null, isActive: Boolean(stored.isActive), keys: stored.keys, secrets: stored.secrets }
          : null
      }
    />
  );
}
