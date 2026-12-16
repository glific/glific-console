import { describe, expect, it } from "vitest";
import { assistantModels } from "@/mocks/assistants";
import {
  configForModel,
  defaultModelName,
  findModel,
  isDeprecatedModel,
  parseModels,
  replacementModel,
  versionLock,
} from "./models";

const models = parseModels(assistantModels);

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

describe("model settings from Kaapi", () => {
  it("drops settings of the wrong type rather than trusting them", () => {
    const [model] = parseModels([
      {
        modelName: "odd",
        completionType: ["text"],
        config: JSON.stringify({ effort: { options: "low,high", default: 3 }, temperature: { min: "0", max: 1 } }),
        badge: null,
        category: "all",
      },
    ]);
    expect(model?.effort).toEqual({ default: 3 });
    expect(model?.temperature).toEqual({ max: 1 });
  });
});
