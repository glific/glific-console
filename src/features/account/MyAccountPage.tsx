import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/PageHeader";
import { AccountSettings } from "./AccountSettings";

export function MyAccountPage() {
  const { t } = useTranslation();
  return (
    <div className="flex max-w-2xl flex-col gap-section">
      <PageHeader title={t("account.title")} />
      <AccountSettings />
    </div>
  );
}
