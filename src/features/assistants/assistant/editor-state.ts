import type { AssistantInput } from "@/graphql/generated/graphql";
import type { Assistant } from "../api";
import { isRecord, type JsonRecord, parseJson } from "../json";
import { type AssistantModel, configForModel, defaultModelName, findModel, type ModelConfig } from "../models";
import type { AssistantVersion, KnowledgeFile } from "../versions";

export interface Guardrails {
  input: JsonRecord[];
  output: JsonRecord[];
}

export interface EditorState {
  prompt: string;
  config: ModelConfig;
  files: KnowledgeFile[];
  guardrails: Guardrails;
}

export type EditorSection = "instructions" | "knowledge" | "guardrails";

/** A new assistant starts with privacy protection on, as in the current app. */
const NEW_ASSISTANT_GUARDRAILS: Guardrails = { input: [{ type: "pii_remover" }], output: [] };

function parseGuardrailList(raw: unknown): JsonRecord[] {
  const list = parseJson(raw);
  return Array.isArray(list) ? list.filter(isRecord) : [];
}

const numberText = (value: number | null | undefined) => (value == null ? "" : String(value));

function configFor(models: readonly AssistantModel[], model: string, temperature: string, effort: string) {
  if (model) return { model, temperature, effort };
  const fallback = findModel(models, defaultModelName(models));
  return fallback ? configForModel(fallback) : { model: "", temperature: "", effort: "" };
}

export function stateFromVersion(version: AssistantVersion, models: readonly AssistantModel[]): EditorState {
  return {
    prompt: version.prompt,
    config: configFor(models, version.model, numberText(version.temperature), version.effort ?? ""),
    files: version.knowledgeBase?.files ?? [],
    guardrails: {
      input: parseGuardrailList(version.inputGuardrails),
      output: parseGuardrailList(version.outputGuardrails),
    },
  };
}

/** An assistant saved before versions existed. */
export function stateFromAssistant(assistant: Assistant, models: readonly AssistantModel[]): EditorState {
  return {
    prompt: assistant.instructions ?? "",
    config: configFor(models, assistant.model ?? "", numberText(assistant.temperature), assistant.effort ?? ""),
    files: (assistant.vectorStore?.files ?? []).flatMap((file) =>
      file?.id ? [{ fileId: file.id, filename: file.name ?? file.id, fileSize: file.fileSize ?? null }] : [],
    ),
    guardrails: { input: [], output: [] },
  };
}

export const newAssistantState = (models: readonly AssistantModel[]): EditorState => ({
  prompt: "",
  config: configFor(models, "", "", ""),
  files: [],
  guardrails: NEW_ASSISTANT_GUARDRAILS,
});

/** Guardrails compare regardless of order, and of blank or reordered lines in their settings. */
function normalise(value: unknown): unknown {
  if (Array.isArray(value))
    return value
      .map(normalise)
      .map((item) => JSON.stringify(item))
      .sort();
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, normalise(value[key])]),
    );
  }
  if (typeof value === "string") return value.trim();
  return value;
}

const same = (a: unknown, b: unknown) => JSON.stringify(normalise(a)) === JSON.stringify(normalise(b));

export function changedSections(current: EditorState, baseline: EditorState): Record<EditorSection, boolean> {
  return {
    instructions: current.prompt !== baseline.prompt || !same(current.config, baseline.config),
    knowledge: JSON.stringify(current.files) !== JSON.stringify(baseline.files),
    guardrails: !same(current.guardrails, baseline.guardrails),
  };
}

/** The backend rejects a temperature or reasoning effort on a model that doesn't take one. */
export function saveInput(state: EditorState, models: readonly AssistantModel[]): AssistantInput {
  const model = findModel(models, state.config.model);
  const temperature = Number(state.config.temperature);
  return {
    instructions: state.prompt,
    model: state.config.model,
    ...(model?.temperature && state.config.temperature !== "" && Number.isFinite(temperature) ? { temperature } : {}),
    ...(model?.effort && state.config.effort ? { effort: state.config.effort } : {}),
    inputGuardrails: JSON.stringify(state.guardrails.input),
    outputGuardrails: JSON.stringify(state.guardrails.output),
  };
}
