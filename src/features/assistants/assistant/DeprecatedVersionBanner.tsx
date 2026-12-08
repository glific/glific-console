import { TriangleAlertIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import {
  type AssistantModel,
  configForModel,
  defaultModelName,
  findModel,
  isDeprecatedModel,
  type ModelConfig,
} from "../models";
import type { AssistantVersion } from "../versions";

interface DeprecatedVersionBannerProps {
  /** The retired model the version shown is on. */
  model: string;
  selectedId: string | null;
  versions: readonly AssistantVersion[];
  models: readonly AssistantModel[];
  onPickVersion: (id: string) => void;
  onCopyToDraft: (config: ModelConfig) => void;
}

/** A version on a retired model can be looked at, or copied onto a current model as a new draft. */
export function DeprecatedVersionBanner({
  model,
  selectedId,
  versions,
  models,
  onPickVersion,
  onCopyToDraft,
}: DeprecatedVersionBannerProps) {
  const { t } = useTranslation();
  const replacement = findModel(models, defaultModelName(models));
  const live = versions.find((v) => v.isLive);
  const canOpenLive = live && live.id !== selectedId && !isDeprecatedModel(models, live.model);
  return (
    <Alert>
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>{t("assistants.deprecated.title")}</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        <p>{t("assistants.deprecated.description", { model, replacement: replacement?.name ?? "" })}</p>
        <span className="flex flex-wrap gap-inline">
          {replacement ? (
            <Button
              size="sm"
              onClick={() => {
                onCopyToDraft(configForModel(replacement));
                toast(t("assistants.deprecated.copied", { model: replacement.name }));
              }}
            >
              {t("assistants.deprecated.copy")}
            </Button>
          ) : null}
          {canOpenLive ? (
            <Button size="sm" variant="outline" onClick={() => onPickVersion(live.id)}>
              {t("assistants.deprecated.openLive", { version: live.label })}
            </Button>
          ) : null}
        </span>
      </AlertDescription>
    </Alert>
  );
}
