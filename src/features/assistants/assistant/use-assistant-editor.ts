import { useState } from "react";
import { type AssistantModel, isDeprecatedModel } from "../models";
import { changedSections, type EditorState } from "./editor-state";

/** What the editor loads: a version, the assistant itself, or a blank new one; `key` says which. */
export interface EditorSource {
  key: string;
  state: EditorState;
}

/**
 * The assistant's settings being edited, against the saved ones they started from. Loading another source (picking
 * a version, or a save landing as a new one) replaces both.
 */
export function useAssistantEditor(source: EditorSource, models: readonly AssistantModel[], isNew: boolean) {
  const [loaded, setLoaded] = useState(source);
  const [draft, setDraft] = useState(source.state);
  if (loaded.key !== source.key) {
    setLoaded(source);
    setDraft(source.state);
  }
  const baseline = loaded.state;
  const changed = changedSections(draft, baseline);
  const readOnly =
    !isNew && isDeprecatedModel(models, baseline.config.model) && isDeprecatedModel(models, draft.config.model);

  return {
    state: draft,
    baseline,
    changed,
    isDirty: changed.instructions || changed.knowledge || changed.guardrails,
    readOnly,
    update: (patch: Partial<EditorState>) => setDraft((current) => ({ ...current, ...patch })),
    discard: () => setDraft(baseline),
    markSaved: () => setLoaded((current) => ({ ...current, state: draft })),
  };
}

export type AssistantEditor = ReturnType<typeof useAssistantEditor>;
