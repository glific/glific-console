import { describe, expect, it } from "vitest";
import { assistantModels } from "@/mocks/assistants";
import { parseModels } from "../models";
import { version } from "../test-version";
import { changedSections, newAssistantState, saveInput, stateFromVersion } from "./editor-state";

const models = parseModels(assistantModels);

describe("editor state", () => {
  it("starts a new assistant on the default model with privacy protection on", () => {
    const state = newAssistantState(models);
    expect(state.config).toEqual({ model: "gpt-4o", temperature: "1", effort: "" });
    expect(state.guardrails.input).toEqual([{ type: "pii_remover" }]);
  });

  it("marks only the sections that changed", () => {
    const saved = stateFromVersion(version("a", 1, 0), models);
    expect(changedSections(saved, saved)).toEqual({ instructions: false, knowledge: false, guardrails: false });
    expect(changedSections({ ...saved, prompt: "New" }, saved).instructions).toBe(true);
    expect(changedSections({ ...saved, prompt: "New" }, saved).guardrails).toBe(false);
  });

  it("compares guardrails regardless of order", () => {
    const saved = stateFromVersion(
      version("a", 1, 0, { inputGuardrails: JSON.stringify([{ type: "a" }, { type: "b", on: true }]) }),
      models,
    );
    const reordered = {
      ...saved,
      guardrails: { ...saved.guardrails, input: [{ on: true, type: "b" }, { type: "a" }] },
    };
    expect(changedSections(reordered, saved).guardrails).toBe(false);
  });

  it("sends only the settings the model takes", () => {
    const state = newAssistantState(models);
    expect(saveInput(state, models)).toMatchObject({ model: "gpt-4o", temperature: 1 });
    const onGpt5 = { ...state, config: { model: "gpt-5", temperature: "0.5", effort: "high" } };
    const input = saveInput(onGpt5, models);
    expect(input).toMatchObject({ model: "gpt-5", effort: "high" });
    expect(input).not.toHaveProperty("temperature");
  });
});
