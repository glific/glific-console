import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrganizationFlows } from "./api";
import { OrganizationFlowsForm } from "./OrganizationFlowsForm";
import { formValues } from "./organization-flows-values";

export function OrganizationFlowsPage() {
  const { t } = useTranslation();
  const query = useOrganizationFlows();
  const organization = query.data?.organization;

  // A null organisation has finished loading too: without this the skeleton would never go away.
  if (query.isError || (query.isSuccess && !organization?.id)) {
    return (
      <ErrorState className="max-w-2xl" title={t("organizationFlows.loadError")} onRetry={() => void query.refetch()} />
    );
  }
  if (query.isPending || !organization?.id) {
    return (
      <div aria-busy="true" className="flex max-w-2xl flex-col gap-stack">
        <span className="sr-only">{t("common.loading")}</span>
        {["default", "days", "start", "stop", "newcontact"].map((row) => (
          <div key={row} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <OrganizationFlowsForm
      key={organization.id}
      id={organization.id}
      defaults={formValues(organization)}
      flows={query.data.flows}
    />
  );
}
