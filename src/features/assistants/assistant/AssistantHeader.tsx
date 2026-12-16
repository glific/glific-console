import { BookOpenIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AssistantIcon } from "../AssistantIcon";
import { AssistantIdCopy } from "../AssistantIdCopy";
import type { Assistant } from "../api";
import { ASSISTANTS_HELP_URL } from "../help";
import type { AssistantVersion } from "../versions";
import { AssistantName } from "./AssistantName";
import type { AssistantEditor } from "./use-assistant-editor";
import { VersionActions } from "./VersionActions";
import { VersionSelect } from "./VersionSelect";

interface AssistantHeaderProps {
  assistant: Assistant | null;
  name: string;
  onDraftNameChange: (name: string) => void;
  versions: readonly AssistantVersion[];
  selected: AssistantVersion | null;
  retiredIds: ReadonlySet<string>;
  onPickVersion: (id: string) => void;
  editor: AssistantEditor;
  saving: boolean;
  saveBlocked: boolean;
  onSave: () => void;
  onWentLive: () => void;
}

export function AssistantHeader({
  assistant,
  name,
  onDraftNameChange,
  versions,
  selected,
  retiredIds,
  onPickVersion,
  editor,
  saving,
  saveBlocked,
  onSave,
  onWentLive,
}: AssistantHeaderProps) {
  const { t } = useTranslation();
  const live = versions.find((version) => version.isLive);
  return (
    <PageHeader
      breadcrumbs={[{ label: t("assistants.list.title"), destination: { to: "/assistants", end: true } }]}
      title={
        <span className="flex min-w-0 items-center gap-3">
          <AssistantIcon size="lg" />
          <AssistantName assistant={assistant} name={name} onDraftNameChange={onDraftNameChange} />
        </span>
      }
      description={
        <span className="flex flex-wrap items-center gap-inline">
          {assistant ? null : <Badge variant="info">{t("assistants.detail.new")}</Badge>}
          {live ? <Badge variant="success">{t("assistants.liveVersion", { version: live.label })}</Badge> : null}
          {assistant && !live ? <Badge variant="neutral">{t("assistants.notLive")}</Badge> : null}
          {assistant?.assistantDisplayId ? <AssistantIdCopy id={assistant.assistantDisplayId} /> : null}
        </span>
      }
      actions={
        <>
          {versions.length > 0 ? (
            <VersionSelect versions={versions} selected={selected} retiredIds={retiredIds} onPick={onPickVersion} />
          ) : null}
          <Button variant="ghost" asChild>
            <a href={ASSISTANTS_HELP_URL} target="_blank" rel="noreferrer">
              <BookOpenIcon aria-hidden="true" />
              {t("assistants.howToUse")}
              <span className="sr-only">{t("common.opensInNewTab")}</span>
            </a>
          </Button>
          <VersionActions
            assistantId={assistant?.id ?? null}
            versions={versions}
            selected={selected}
            editor={editor}
            saving={saving}
            saveBlocked={saveBlocked}
            onSave={onSave}
            onWentLive={onWentLive}
          />
        </>
      }
    />
  );
}
