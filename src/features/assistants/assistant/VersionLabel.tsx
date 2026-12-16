import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import type { AssistantVersion } from "../versions";

export function VersionLabel({ version }: { version: AssistantVersion }) {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-1.5">
      {t("assistants.versions.version", { version: version.label })}
      {version.isLive ? <Badge variant="success">{t("assistants.versions.live")}</Badge> : null}
      {version.status === "in_progress" ? <Badge variant="info">{t("assistants.versions.inProgress")}</Badge> : null}
      {version.status === "failed" ? <Badge variant="danger">{t("assistants.versions.failed")}</Badge> : null}
    </span>
  );
}
