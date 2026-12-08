import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { UnsavedChangesGuard } from "@/components/form/UnsavedChangesGuard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Assistant } from "../api";
import { ConfirmDialog } from "../ConfirmDialog";
import { InstructionsPanel } from "../instructions/InstructionsPanel";
import type { AssistantModel } from "../models";
import { type AssistantVersion, defaultVersion, sortVersions } from "../versions";
import { AssistantHeader } from "./AssistantHeader";
import { DeprecatedVersionBanner } from "./DeprecatedVersionBanner";
import { newAssistantState, stateFromAssistant, stateFromVersion } from "./editor-state";
import { UnsavedDot } from "./UnsavedDot";
import { type EditorSource, useAssistantEditor } from "./use-assistant-editor";
import { useSaveVersion } from "./use-save-version";
import { useVersionUpdates } from "./use-version-updates";

interface AssistantWorkspaceProps {
  /** Null while making a new one. */
  assistant: Assistant | null;
  versions: readonly AssistantVersion[];
  models: readonly AssistantModel[];
}

type Tab = "instructions";

function editorSource(
  assistant: Assistant | null,
  version: AssistantVersion | null,
  models: readonly AssistantModel[],
): EditorSource {
  if (version) return { key: `version-${version.id}`, state: stateFromVersion(version, models) };
  if (assistant) return { key: `assistant-${assistant.id}`, state: stateFromAssistant(assistant, models) };
  return { key: "new", state: newAssistantState(models) };
}

const isNewer = (version: AssistantVersion, than: AssistantVersion) =>
  version.major > than.major || (version.major === than.major && version.minor > than.minor);

export function AssistantWorkspace({ assistant, versions, models }: AssistantWorkspaceProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isNew = assistant === null;
  const sorted = sortVersions(versions);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [switchTo, setSwitchTo] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("instructions");
  const [draftName, setDraftName] = useState(() => t("assistants.untitled"));
  // A save or a go-live makes a new version on the server, which can land after the mutation returns: once a
  // version newer than this one shows up, it's picked. `null` means any version will do.
  const [awaitingAbove, setAwaitingAbove] = useState<AssistantVersion | null | undefined>(undefined);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const newest = sorted[0];
  if (awaitingAbove !== undefined && newest && (awaitingAbove === null || isNewer(newest, awaitingAbove))) {
    setAwaitingAbove(undefined);
    setPickedId(newest.id);
  }

  const selected = sorted.find((version) => version.id === pickedId) ?? defaultVersion(sorted) ?? null;
  const editor = useAssistantEditor(editorSource(assistant, selected, models), models, isNew);
  useVersionUpdates(assistant?.id);

  const save = useSaveVersion({
    assistant,
    selected,
    models,
    editor,
    name: draftName,
    onCreated: setCreatedId,
    onSaved: () => setAwaitingAbove(newest ?? null),
  });

  // Navigating waits for the render after the save, so the unsaved-changes guard sees the editor as clean.
  useEffect(() => {
    if (createdId && !editor.isDirty) navigate(`/assistants/${createdId}`, { replace: true });
  }, [createdId, editor.isDirty, navigate]);

  const pickVersion = (id: string) => {
    if (id === selected?.id) return;
    if (editor.isDirty) setSwitchTo(id);
    else setPickedId(id);
  };

  return (
    <div className="flex flex-col gap-section">
      <AssistantHeader
        assistant={assistant}
        name={assistant?.name ?? draftName}
        onDraftNameChange={setDraftName}
        versions={sorted}
        selected={selected}
        onPickVersion={pickVersion}
        editor={editor}
        saving={save.isPending}
        onSave={save.run}
        onWentLive={() => setAwaitingAbove(newest ?? null)}
      />
      {editor.readOnly ? (
        <DeprecatedVersionBanner
          model={editor.baseline.config.model}
          selectedId={selected?.id ?? null}
          versions={sorted}
          models={models}
          onPickVersion={pickVersion}
          onCopyToDraft={(config) => {
            editor.update({ config });
            setTab("instructions");
          }}
        />
      ) : null}
      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <TabsList aria-label={t("assistants.detail.parts")}>
          <TabsTrigger value="instructions">
            {t("assistants.instructions.title")}
            {editor.changed.instructions ? <UnsavedDot /> : null}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="instructions" className="pt-stack">
          <InstructionsPanel editor={editor} models={models} />
        </TabsContent>
      </Tabs>
      <ConfirmDialog
        open={switchTo !== null}
        onOpenChange={(open) => !open && setSwitchTo(null)}
        title={t("assistants.unsaved.switch.title")}
        description={t("assistants.unsaved.switch.description")}
        confirm={t("assistants.unsaved.switch.confirm")}
        cancel={t("assistants.unsaved.keepEditing")}
        destructive
        onConfirm={() => {
          setPickedId(switchTo);
          setSwitchTo(null);
        }}
      />
      <UnsavedChangesGuard when={editor.isDirty} />
    </div>
  );
}
