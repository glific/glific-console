import { useCallback, useState } from "react";
import type { ModelConfig, VersionLock } from "../models";
import { changedSections, type EditorState } from "./editor-state";

/** What the editor loads: a version, the assistant itself, or a blank new one; `key` says which. */
export interface EditorSource {
  key: string;
  state: EditorState;
}

/**
 * The assistant's settings being edited, against the saved ones they started from. Loading another source (picking
 * a version, or a save landing as a new one) replaces both. A locked source can only be looked at until it's copied
 * into a new draft.
 */
export function useAssistantEditor(source: EditorSource, lock: VersionLock | null) {
  const [loaded, setLoaded] = useState(source);
  const [draft, setDraft] = useState(source.state);
  const [copied, setCopied] = useState(false);
  if (loaded.key !== source.key) {
    setLoaded(source);
    setDraft(source.state);
    setCopied(false);
  }
  /**
   * The default model, once the models arrive for a new assistant: it fills in where no model is set yet,
   * keeping everything written meanwhile, and doesn't count as a change.
   */
  const fillDefaultConfig = useCallback((config: ModelConfig) => {
    setLoaded((current) =>
      current.state.config.model ? current : { ...current, state: { ...current.state, config } },
    );
    setDraft((current) => (current.config.model ? current : { ...current, config }));
  }, []);
  const baseline = loaded.state;
  const changed = changedSections(draft, baseline);

  return {
    state: draft,
    baseline,
    changed,
    isDirty: changed.instructions || changed.knowledge || changed.guardrails,
    lock: copied ? null : lock,
    readOnly: lock !== null && !copied,
    update: (patch: Partial<EditorState>) => setDraft((current) => ({ ...current, ...patch })),
    copyToDraft: (config: ModelConfig) => {
      setDraft((current) => ({ ...current, config }));
      setCopied(true);
    },
    discard: () => {
      setDraft(baseline);
      setCopied(false);
    },
    markSaved: () => setLoaded((current) => ({ ...current, state: draft })),
    fillDefaultConfig,
  };
}

export type AssistantEditor = ReturnType<typeof useAssistantEditor>;
