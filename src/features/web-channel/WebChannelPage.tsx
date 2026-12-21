import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useWebChannel } from "./api";
import { WebChannelForm } from "./WebChannelForm";

export function WebChannelPage() {
  const { t } = useTranslation();
  const webChannel = useWebChannel();

  if (webChannel.isError) {
    return (
      <ErrorState className="max-w-2xl" title={t("webChannel.loadError")} onRetry={() => void webChannel.refetch()} />
    );
  }
  if (webChannel.isPending) {
    return (
      <div aria-busy="true" className="flex max-w-2xl flex-col gap-stack">
        <span className="sr-only">{t("common.loading")}</span>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-6 w-64" />
      </div>
    );
  }
  const { credential, defaults, logo, organizationShortcode } = webChannel.data;
  return (
    <WebChannelForm
      // Remount when a credential first appears, so the form starts from it.
      key={credential?.id ?? "new"}
      saved={credential}
      defaults={defaults}
      logo={logo}
      organizationShortcode={organizationShortcode}
    />
  );
}
