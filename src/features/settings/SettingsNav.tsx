import { useTranslation } from "react-i18next";
import { SectionNav, type SectionNavItem } from "@/components/SectionNav";
import { Separator } from "@/components/ui/separator";
import { admins, useAccess } from "@/features/auth/current-user";
import { useOrganizationServices } from "@/features/organization/organization";
import { currentAppUrl } from "@/lib/backend";
import { useProviders } from "./api";

const REBUILT_PROVIDERS = new Set([
  "bigquery",
  "exotel",
  "google_cloud_storage",
  "google_sheets",
  "google_slides",
  "gupshup",
  "maytapi",
]);

// Tabs move here one at a time; until then a tab opens its page in the current app, so Settings stays complete.
export function SettingsNav() {
  const { t } = useTranslation();
  const services = useOrganizationServices();
  const isAdmin = useAccess().can(admins);
  // The backend serves providers to admins only; a manager's request would fail and retry on every visit.
  const providers = useProviders({ enabled: isAdmin }).data ?? [];

  const staff: SectionNavItem = {
    id: "staff",
    label: t("settings.tabs.staff"),
    destination: { to: "/settings/staff" },
  };
  // Managers can open only Staff, as in the current app.
  if (!isAdmin) {
    return (
      <div className="flex flex-col gap-stack md:w-60 md:shrink-0">
        <SectionNav label={t("settings.nav.general")} items={[staff]} variant="column" />
      </div>
    );
  }

  const general: SectionNavItem[] = [
    { id: "organization", label: t("settings.tabs.organization"), destination: { to: "/settings/organization" } },
    staff,
    {
      id: "flows",
      label: t("settings.tabs.flows"),
      destination: { to: "/settings/flows" },
    },
    { id: "billing", label: t("settings.tabs.billing"), destination: { href: currentAppUrl("/settings/billing") } },
    ...(services.enabled("webChannelEnabled")
      ? [
          {
            id: "webChannel",
            label: t("settings.tabs.webChannel"),
            destination: { to: "/settings/web-channel" },
          },
        ]
      : []),
  ];
  const integrations: SectionNavItem[] = providers
    .filter((provider) => provider.shortcode !== "web_channel")
    .map((provider) => ({
      id: provider.shortcode,
      label: provider.name,
      destination: REBUILT_PROVIDERS.has(provider.shortcode)
        ? { to: `/settings/${provider.shortcode}` }
        : { href: currentAppUrl(`/settings/${provider.shortcode}`) },
    }));

  return (
    <div className="flex flex-col gap-stack md:w-60 md:shrink-0">
      <SectionNav label={t("settings.nav.general")} items={general} variant="column" />
      {integrations.length > 0 ? (
        <>
          <Separator />
          <SectionNav label={t("settings.nav.integrations")} items={integrations} variant="column" />
        </>
      ) : null}
    </div>
  );
}
