import { useTranslation } from "react-i18next";
import { SectionNav, type SectionNavItem } from "@/components/SectionNav";
import { Separator } from "@/components/ui/separator";
import { useOrganizationServices } from "@/features/organization/organization";
import { currentAppUrl } from "@/lib/backend";
import { useProviders } from "./api";

// Tabs move here one at a time; until then a tab opens its page in the current app, so Settings stays complete.
export function SettingsNav() {
  const { t } = useTranslation();
  const services = useOrganizationServices();
  const providers = useProviders().data ?? [];

  const general: SectionNavItem[] = [
    { id: "organization", label: t("settings.tabs.organization"), destination: { to: "/settings/organization" } },
    {
      id: "flows",
      label: t("settings.tabs.flows"),
      destination: { href: currentAppUrl("/settings/organization-flows") },
    },
    { id: "billing", label: t("settings.tabs.billing"), destination: { href: currentAppUrl("/settings/billing") } },
    ...(services.enabled("webChannelEnabled")
      ? [
          {
            id: "webChannel",
            label: t("settings.tabs.webChannel"),
            destination: { href: currentAppUrl("/settings/web_channel") },
          },
        ]
      : []),
  ];
  const integrations: SectionNavItem[] = providers
    .filter((provider) => provider.shortcode !== "web_channel")
    .map((provider) => ({
      id: provider.shortcode,
      label: provider.name,
      destination: { href: currentAppUrl(`/settings/${provider.shortcode}`) },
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
