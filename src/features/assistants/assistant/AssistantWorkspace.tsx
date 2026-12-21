import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { UnsavedChangesGuard } from "@/components/form/UnsavedChangesGuard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Assistant } from "../api";
import { InstructionsPanel } from "../instructions/InstructionsPanel";
import { type AssistantModel, configForModel, defaultModelName, findModel, versionLock } from "../models";
import { type AssistantVersion, defaultVersion, sortVersions } from "../versions";
import { AssistantHeader } from "./AssistantHeader";
import { DeprecatedVersionBanner } from "./DeprecatedVersionBanner";
import { newAssistantState, stateFromAssistant, stateFromVersion } from "./editor-state";
import { ModelsUnavailableAlert } from "./ModelsUnavailableAlert";
import { UnsavedDot } from "./UnsavedDot";
import { type EditorSource, useAssistantEditor } from "./use-assistant-editor";
import { useSaveVersion } from "./use-save-version";
import { useVersionUpdates } from "./use-version-updates";

interface AssistantWorkspaceProps {
  /** Null while making a new one. */
  assistant: Assistant | null;
  versions: readonly AssistantVersion[];
  models: readonly AssistantModel[];
  /** Set when the models couldn't load: the page still shows, but nothing can be saved until they do. */
  modelsError: { message: string; retry: () => void } | null;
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

const NEW_VERSION_WAIT_MS = 30_000;

const isNewer = (version: AssistantVersion, than: AssistantVersion) =>
  version.major > than.major || (version.major === than.major && version.minor > than.minor);

export function AssistantWorkspace({ assistant, versions, models, modelsError }: AssistantWorkspaceProps) {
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

  const selected = sorted.find((version) => version.id === pickedId) ?? defaultVersion(sorted) ?? null;
  // Judged on what was loaded, so a version saved without a model isn't unlocked by the default filling in.
  const lockedModel = selected?.model ?? assistant?.model ?? "";
  const lock = isNew ? null : versionLock(models, selected ?? { model: lockedModel });
  const editor = useAssistantEditor(editorSource(assistant, selected, models), lock);
  const retiredIds = new Set(sorted.filter((version) => versionLock(models, version)).map((version) => version.id));
  useVersionUpdates(assistant?.id);

  // A version that lands after a save or go-live is opened only while nothing is being edited, so it never replaces
  // a draft; and the wait ends after a while, so a colleague's later version doesn't switch the screen.
  useEffect(() => {
    if (awaitingAbove === undefined || !newest || editor.isDirty) return;
    if (awaitingAbove === null || isNewer(newest, awaitingAbove)) {
      setAwaitingAbove(undefined);
      setPickedId(newest.id);
    }
  }, [awaitingAbove, newest, editor.isDirty]);
  useEffect(() => {
    if (awaitingAbove === undefined) return;
    const timer = setTimeout(() => setAwaitingAbove(undefined), NEW_VERSION_WAIT_MS);
    return () => clearTimeout(timer);
  }, [awaitingAbove]);

  // A new assistant opened before the models loaded gets the default model when they arrive, keeping its draft.
  const defaultModel = findModel(models, defaultModelName(models));
  useEffect(() => {
    if (isNew && defaultModel) editor.fillDefaultConfig(configForModel(defaultModel));
  }, [isNew, defaultModel, editor.fillDefaultConfig]);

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
        retiredIds={retiredIds}
        onPickVersion={pickVersion}
        editor={editor}
        saving={save.isPending}
        saveBlocked={models.length === 0}
        onSave={save.run}
        onWentLive={() => setAwaitingAbove(newest ?? null)}
      />
      {modelsError ? <ModelsUnavailableAlert message={modelsError.message} onRetry={modelsError.retry} /> : null}
      {editor.readOnly ? (
        <DeprecatedVersionBanner
          lock={lock ?? "deprecatedModel"}
          model={lockedModel}
          selectedId={selected?.id ?? null}
          versions={sorted}
          models={models}
          onPickVersion={pickVersion}
          onCopyToDraft={(config) => {
            editor.copyToDraft(config);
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
          <InstructionsPanel editor={editor} models={models} unavailableModel={lock ? lockedModel : null} />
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
