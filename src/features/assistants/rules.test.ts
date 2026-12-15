import { describe, expect, it } from "vitest";
import { assistantModels } from "@/mocks/assistants";
import { changedSections, newAssistantState, saveInput, stateFromVersion } from "./assistant/editor-state";
import {
  configForModel,
  defaultModelName,
  findModel,
  isDeprecatedModel,
  parseModels,
  replacementModel,
  versionLock,
} from "./models";
import { formatScore, parseAssistantHealth, scoreBand } from "./scores";
import { type AssistantVersion, defaultVersion, goLiveBlock, nextLiveLabel, sortVersions } from "./versions";

const models = parseModels(assistantModels);

function version(
  id: string,
  major: number,
  minor: number,
  overrides: Partial<AssistantVersion> = {},
): AssistantVersion {
  return {
    id,
    major,
    minor,
    label: `${major}.${minor}`,
    model: "gpt-4o",
    prompt: "Answer from the handbook.",
    temperature: 0.2,
    effort: null,
    inputGuardrails: "[]",
    outputGuardrails: "[]",
    status: "ready",
    isLive: false,
    deprecatedAt: null,
    savedAt: null,
    knowledgeBase: null,
    ...overrides,
  };
}

describe("models", () => {
  it("keeps only text models and reads each one's settings", () => {
    expect(models.map((m) => m.name)).toEqual(["gpt-4o", "gpt-5", "gpt-4-turbo"]);
    expect(findModel(models, "gpt-4o")?.temperature?.default).toBe(1);
    expect(findModel(models, "gpt-5")?.effort?.options).toEqual(["low", "medium", "high"]);
  });

  it("treats to_be_deprecated, and any model no longer listed, as deprecated", () => {
    expect(isDeprecatedModel(models, "gpt-4-turbo")).toBe(true);
    expect(isDeprecatedModel(models, "gpt-3.5")).toBe(true);
    expect(isDeprecatedModel(models, "gpt-4o")).toBe(false);
  });

  it("locks a version on a deprecated model, or one the backend retired", () => {
    expect(versionLock(models, { model: "gpt-4-turbo" })).toBe("deprecatedModel");
    expect(versionLock(models, { model: "gpt-4o", deprecatedAt: "2026-12-09T00:00:00Z" })).toBe("retiredVersion");
    expect(versionLock(models, { model: "gpt-4o", deprecatedAt: null })).toBeNull();
  });

  it("copies a locked version onto a current model other than its own", () => {
    expect(replacementModel(models, "gpt-4-turbo")?.name).toBe("gpt-4o");
    expect(replacementModel(models, "gpt-4o")?.name).toBe("gpt-5");
    expect(replacementModel([], "gpt-4o")).toBeUndefined();
  });

  it("defaults to the recommended model, and resets settings to the new model's", () => {
    expect(defaultModelName(models)).toBe("gpt-4o");
    const gpt5 = findModel(models, "gpt-5");
    expect(gpt5 && configForModel(gpt5)).toEqual({ model: "gpt-5", temperature: "", effort: "medium" });
  });
});

describe("versions", () => {
  const versions = sortVersions([version("a", 1, 0), version("c", 2, 1), version("b", 2, 0, { isLive: true })]);

  it("sorts newest first and shows the live one by default", () => {
    expect(versions.map((v) => v.label)).toEqual(["2.1", "2.0", "1.0"]);
    expect(defaultVersion(versions)?.id).toBe("b");
  });

  it("goes live as the next major, or keeps a first whole version's label", () => {
    expect(nextLiveLabel(versions, version("c", 2, 1))).toBe("3.0");
    expect(nextLiveLabel([version("a", 1, 0)], version("a", 1, 0))).toBe("1.0");
    expect(nextLiveLabel([version("a", 1, 0), version("b", 1, 1)], version("b", 1, 1))).toBe("2.0");
  });

  it("says why a version can't go live", () => {
    expect(goLiveBlock(version("a", 1, 0, { isLive: true }))).toBe("live");
    expect(goLiveBlock(version("a", 1, 0, { status: "in_progress" }))).toBe("in_progress");
    expect(goLiveBlock(version("a", 1, 0, { status: "failed" }))).toBe("failed");
    expect(goLiveBlock(version("a", 1, 0))).toBeNull();
  });
});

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

describe("scores", () => {
  it("bands scores out of 5 and reads the live version's health", () => {
    expect([scoreBand(4), scoreBand(3.9), scoreBand(1.9)]).toEqual(["good", "okay", "bad"]);
    expect(formatScore(4)).toBe("4.0");
    expect(formatScore(4.25)).toBe("4.25");
    expect(parseAssistantHealth('{"overall_score": 4.2}')).toBe(4.2);
    expect(parseAssistantHealth(null)).toBeNull();
  });
});
