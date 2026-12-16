import type { AssistantModelsQuery } from "@/graphql/generated/graphql";
import { isRecord, parseJson } from "./json";

export type ModelCategory = "recommended" | "all" | "deprecated";

export interface ModelParamSpec {
  description?: string;
  min?: number;
  max?: number;
  default?: number | string;
  options?: string[];
}

export interface AssistantModel {
  name: string;
  badge: string | null;
  category: ModelCategory;
  temperature?: ModelParamSpec;
  effort?: ModelParamSpec;
}

/** What the editor holds for a model; `""` means the model has no such setting, or it was cleared. */
export interface ModelConfig {
  model: string;
  temperature: string;
  effort: string;
}

export const MODEL_CATEGORIES: readonly ModelCategory[] = ["recommended", "all", "deprecated"];

function asCategory(category: string | null | undefined): ModelCategory {
  if (category === "recommended" || category === "all" || category === "deprecated") return category;
  return category === "to_be_deprecated" ? "deprecated" : "all";
}

const number = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : undefined);

/** Kaapi's config is free-form JSON, so each field is checked rather than trusted. */
function paramSpec(config: unknown, param: "temperature" | "effort"): ModelParamSpec | undefined {
  const spec = isRecord(config) ? config[param] : undefined;
  if (!isRecord(spec)) return undefined;
  const options = Array.isArray(spec.options) ? spec.options.filter((o): o is string => typeof o === "string") : [];
  const fallback = spec.default;
  return {
    ...(typeof spec.description === "string" ? { description: spec.description } : {}),
    ...(number(spec.min) != null ? { min: number(spec.min) } : {}),
    ...(number(spec.max) != null ? { max: number(spec.max) } : {}),
    ...(typeof fallback === "string" || number(fallback) != null ? { default: fallback as string | number } : {}),
    ...(options.length ? { options } : {}),
  };
}

type KaapiModel = NonNullable<NonNullable<AssistantModelsQuery["kaapiModels"]>[number]>;

/** Only text models can back an assistant. */
export function parseModels(models: AssistantModelsQuery["kaapiModels"]): AssistantModel[] {
  return (models ?? [])
    .filter((model): model is KaapiModel => Boolean(model?.modelName && model.completionType?.includes("text")))
    .map((model) => {
      const config = parseJson(model.config);
      return {
        name: model.modelName as string,
        badge: model.badge ?? null,
        category: asCategory(model.category),
        temperature: paramSpec(config, "temperature"),
        effort: paramSpec(config, "effort"),
      };
    });
}

export const findModel = (models: readonly AssistantModel[], name: string) => models.find((m) => m.name === name);

export function defaultModelName(models: readonly AssistantModel[]): string {
  return (
    models.find((m) => m.category === "recommended")?.name ??
    models.find((m) => m.category !== "deprecated")?.name ??
    models[0]?.name ??
    ""
  );
}

/** A model the server no longer lists counts as deprecated: versions on it can be viewed but not edited. */
export function isDeprecatedModel(models: readonly AssistantModel[], name: string): boolean {
  if (!name || models.length === 0) return false;
  const model = findModel(models, name);
  return !model || model.category === "deprecated";
}

/**
 * Why a version can only be looked at: its model is deprecated, or the backend stamped the version itself retired
 * (a model migration does that) while the model is still offered.
 */
export type VersionLock = "deprecatedModel" | "retiredVersion";

export function versionLock(
  models: readonly AssistantModel[],
  version: { model: string; deprecatedAt?: string | null },
): VersionLock | null {
  if (isDeprecatedModel(models, version.model)) return "deprecatedModel";
  return version.deprecatedAt ? "retiredVersion" : null;
}

/** The model a locked version is copied onto: never a deprecated one, nor the locked version's own. */
export function replacementModel(models: readonly AssistantModel[], lockedModel: string): AssistantModel | undefined {
  const usable = models.filter((model) => model.category !== "deprecated" && model.name !== lockedModel);
  return usable.find((model) => model.category === "recommended") ?? usable[0];
}

/** Switching model resets its settings to that model's defaults, since each model takes different ones. */
export function configForModel(model: AssistantModel): ModelConfig {
  const temperature = model.temperature?.default;
  const effort = model.effort?.default;
  return {
    model: model.name,
    temperature: temperature == null ? "" : String(temperature),
    effort: effort == null ? "" : String(effort),
  };
}
