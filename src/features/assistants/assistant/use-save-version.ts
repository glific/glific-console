import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/sonner";
import { errorMessage } from "@/graphql/payload";
import { type Assistant, useCreateAssistant, useUpdateAssistant } from "../api";
import type { AssistantModel } from "../models";
import type { AssistantVersion } from "../versions";
import { saveInput } from "./editor-state";
import type { AssistantEditor } from "./use-assistant-editor";

interface SaveVersionOptions {
  assistant: Assistant | null;
  selected: AssistantVersion | null;
  models: readonly AssistantModel[];
  editor: AssistantEditor;
  /** The name a new assistant is created with. */
  name: string;
  onCreated: (id: string) => void;
  onSaved: () => void;
}

/** Save version: creates the assistant on its first save, otherwise saves the edits as a new minor version. */
export function useSaveVersion({ assistant, selected, models, editor, name, onCreated, onSaved }: SaveVersionOptions) {
  const { t } = useTranslation();
  const create = useCreateAssistant();
  const update = useUpdateAssistant(assistant?.id ?? "");
  // A second click can land before `isPending` disables the button; this stops it making a second version.
  const running = useRef(false);

  const run = async () => {
    if (running.current) return;
    running.current = true;
    const input = saveInput(editor.state, models);
    try {
      if (!assistant) {
        const id = await create.mutateAsync({ ...input, name: name.trim() || t("assistants.untitled") });
        editor.markSaved();
        toast.success(t("assistants.save.created"));
        onCreated(id);
        return;
      }
      await update.mutateAsync({
        ...input,
        name: assistant.name,
        // Left out when there's none, as in the current app: an explicit null could unlink the knowledge base.
        ...(selected?.knowledgeBase?.versionId ? { knowledgeBaseVersionId: selected.knowledgeBase.versionId } : {}),
      });
      editor.markSaved();
      onSaved();
      toast.success(t("assistants.save.done"));
    } catch (error) {
      toast.error(errorMessage(error, t("assistants.save.failed")));
    } finally {
      running.current = false;
    }
  };

  return { run, isPending: create.isPending || update.isPending };
}
