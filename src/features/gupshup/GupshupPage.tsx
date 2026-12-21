import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useGupshup } from "./api";
import { GupshupForm } from "./GupshupForm";
import { isLocked } from "./gupshup-credential";

export function GupshupPage() {
  const { t } = useTranslation();
  const gupshup = useGupshup();

  if (gupshup.isError) {
    return <ErrorState className="max-w-2xl" title={t("gupshup.loadError")} onRetry={() => void gupshup.refetch()} />;
  }
  if (gupshup.isPending) {
    return (
      <div aria-busy="true" className="flex max-w-2xl flex-col gap-stack">
        <span className="sr-only">{t("common.loading")}</span>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  const { credential, defaultKeys, name } = gupshup.data;
  return (
    <GupshupForm
      // Start again from what the backend holds once the credential appears or locks.
      key={`${credential?.id ?? "new"}-${isLocked(credential)}`}
      name={name}
      saved={credential}
      defaultKeys={defaultKeys}
    />
  );
}
