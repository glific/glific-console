import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";
import { PageHeader } from "@/components/PageHeader";
import { SettingsNav } from "./SettingsNav";

export function SettingsLayout() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-section">
      <PageHeader title={t("settings.title")} />
      <div className="flex flex-col gap-section md:flex-row">
        <SettingsNav />
        <div className="flex min-w-0 max-w-2xl flex-1 flex-col">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
