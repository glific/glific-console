import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguages, useOrganizationSettings, useQualityRating } from "./api";
import { OrganizationForm } from "./OrganizationForm";

export function OrganizationSettingsPage() {
  const { t } = useTranslation();
  const organization = useOrganizationSettings();
  const languages = useLanguages();
  const tier = useQualityRating();

  const data = organization.data;
  // A null organisation has finished loading too: without this the skeleton would never go away.
  const missing = organization.isSuccess && !data?.id;
  if (organization.isError || languages.isError || missing) {
    return (
      <ErrorState
        className="max-w-2xl"
        title={t("settings.organization.loadError")}
        onRetry={() => {
          void organization.refetch();
          void languages.refetch();
        }}
      />
    );
  }

  if (organization.isPending || languages.isPending || !data?.id) {
    return (
      <div aria-busy="true" className="flex max-w-2xl flex-col gap-stack">
        <span className="sr-only">{t("common.loading")}</span>
        {["name", "languages", "default", "signature", "phone"].map((row) => (
          <div key={row} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <OrganizationForm
      // Remount on a new id so the form's defaults follow the saved organisation.
      key={data.id}
      id={data.id}
      languages={languages.data}
      allowPhoneUpdate={Boolean(data.setting?.allowBotNumberUpdate)}
      // Quality rating comes from Gupshup and can fail on its own; the form doesn't need it.
      tier={tier.data ?? null}
      defaults={{
        name: data.name ?? "",
        activeLanguageIds: (data.activeLanguages ?? []).flatMap((language) => (language?.id ? [language.id] : [])),
        defaultLanguageId: data.defaultLanguage?.id ?? "",
        signaturePhrase: data.signaturePhrase ?? "",
        phone: data.contact?.phone ?? "",
        sendWarningMail: Boolean(data.setting?.sendWarningMail),
        lowBalanceThreshold: data.setting?.lowBalanceThreshold ?? "",
        criticalBalanceThreshold: data.setting?.criticalBalanceThreshold ?? "",
      }}
    />
  );
}
