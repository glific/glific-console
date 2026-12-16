import { LockIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Spinner } from "@/components/Spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "../ConfirmDialog";
import { type AssistantVersion, goLiveBlock } from "../versions";
import { GoLiveDialog } from "./GoLiveDialog";
import type { AssistantEditor } from "./use-assistant-editor";

interface VersionActionsProps {
  /** Null while making a new one. */
  assistantId: string | null;
  versions: readonly AssistantVersion[];
  selected: AssistantVersion | null;
  editor: AssistantEditor;
  saving: boolean;
  /** Nothing can be saved without the models; the page says why. */
  saveBlocked: boolean;
  onSave: () => void;
  onWentLive: () => void;
}

/** One thing to do at a time: save what's changed, or put the version shown live. */
export function VersionActions({
  assistantId,
  versions,
  selected,
  editor,
  saving,
  saveBlocked,
  onSave,
  onWentLive,
}: VersionActionsProps) {
  const { t } = useTranslation();
  const [discarding, setDiscarding] = useState(false);
  const [goingLive, setGoingLive] = useState(false);

  // As in the current app, Save version shows once something has changed, so a new assistant isn't saved empty.
  if (editor.isDirty) {
    return (
      <>
        {editor.isDirty ? <Badge variant="warning">{t("assistants.unsaved.badge")}</Badge> : null}
        {editor.isDirty && assistantId ? (
          <Button variant="outline" disabled={saving} onClick={() => setDiscarding(true)}>
            {t("assistants.unsaved.discard.action")}
          </Button>
        ) : null}
        <Button disabled={saving || saveBlocked} aria-busy={saving} onClick={onSave}>
          {saving ? <Spinner size="sm" className="text-current" /> : null}
          {t("assistants.save.action")}
        </Button>
        <ConfirmDialog
          open={discarding}
          onOpenChange={setDiscarding}
          title={t("assistants.unsaved.discard.title")}
          description={t("assistants.unsaved.discard.description")}
          confirm={t("assistants.unsaved.discard.confirm")}
          cancel={t("assistants.unsaved.keepEditing")}
          destructive
          onConfirm={() => {
            editor.discard();
            setDiscarding(false);
          }}
        />
      </>
    );
  }

  if (!assistantId || !selected) return null;

  // The deprecated banner says why a locked version can't go live, and the version picker marks one still being
  // prepared or failed; the live version has nothing to do.
  if (editor.readOnly && !selected.isLive) {
    return (
      <Button variant="outline" disabled>
        <LockIcon aria-hidden="true" />
        {t("assistants.goLive.locked")}
      </Button>
    );
  }

  const block = goLiveBlock(selected);
  if (block === "live") return null;
  return (
    <>
      <Button disabled={block !== null} onClick={() => setGoingLive(true)}>
        {t("assistants.goLive.action")}
      </Button>
      <GoLiveDialog
        open={goingLive}
        onOpenChange={setGoingLive}
        assistantId={assistantId}
        versions={versions}
        version={selected}
        onWentLive={onWentLive}
      />
    </>
  );
}
