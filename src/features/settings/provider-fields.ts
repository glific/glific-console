import type { TFunction } from "i18next";
import { z } from "zod/mini";

/** Gupshup shows only these, in this order; once all three are set they can't be changed. */
export const gupshupCredentialFields = ["app_name", "api_key", "app_id"] as const;

export interface ProviderField {
  name: string;
  label: string;
  part: "keys" | "secrets";
  defaultValue: unknown;
  viewOnly: boolean;
  hidden: boolean;
  required: boolean;
  options: { label: string; value: string }[] | null;
}

type Config = Record<string, unknown>;

export function parseJsonObject(value: unknown): Config {
  let parsed = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return {};
    }
  }
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Config) : {};
}

function toField(name: string, config: unknown, part: ProviderField["part"]): ProviderField {
  const spec = parseJsonObject(config);
  const options = spec.type === "select" && Array.isArray(spec.options) ? spec.options : null;
  return {
    name,
    label: typeof spec.label === "string" && spec.label.trim() ? spec.label.trim() : name,
    part,
    defaultValue: spec.default ?? "",
    viewOnly: spec.view_only === true,
    hidden: spec.hide === true,
    required: spec.is_required === true,
    options: options
      ? options.flatMap((option) => {
          const value = parseJsonObject(option);
          return typeof value.id === "string" || typeof value.value === "string"
            ? [{ value: String(value.id ?? value.value), label: String(value.label ?? value.id ?? value.value) }]
            : [];
        })
      : null,
  };
}

const position = (config: unknown) => {
  const value = parseJsonObject(config).position;
  return typeof value === "number" ? value : Number.POSITIVE_INFINITY;
};

/** Every field the provider declares, in display order. Hidden ones are kept so saving doesn't drop their values. */
export function providerFields(shortcode: string, keys: unknown, secrets: unknown): ProviderField[] {
  const keyConfig = parseJsonObject(keys);
  const secretConfig = parseJsonObject(secrets);
  const all = [
    ...Object.entries(keyConfig).map(([name, config]) => ({ config, field: toField(name, config, "keys") })),
    ...Object.entries(secretConfig).map(([name, config]) => ({ config, field: toField(name, config, "secrets") })),
  ];
  if (shortcode === "gupshup") {
    const shown = new Set<string>(gupshupCredentialFields);
    return [
      ...gupshupCredentialFields.flatMap((name) => all.filter((entry) => entry.field.name === name)),
      ...all
        .filter((entry) => !shown.has(entry.field.name))
        .map((entry) => ({ ...entry, field: { ...entry.field, hidden: true } })),
    ].map((entry) => entry.field);
  }
  // jsonb returns keys sorted by length, so a provider that cares about order declares `position`. The sort is
  // stable, so the rest keep their order.
  return all.sort((a, b) => position(a.config) - position(b.config)).map((entry) => entry.field);
}

/** Gupshup stores "NA" for a field it hasn't been given. */
export const isSetGupshupValue = (value: unknown) => typeof value === "string" && value !== "" && value !== "NA";

export function displayValue(value: unknown) {
  if (value === null || value === undefined) return "";
  return typeof value === "string" ? value : JSON.stringify(value);
}

export const isEditable = (field: ProviderField) => !field.viewOnly && !field.hidden;

export interface ProviderValues {
  isActive: boolean;
  values: Record<string, string>;
}

export function providerSchema(t: TFunction, fields: ProviderField[], alwaysActive: boolean) {
  return z.object({ isActive: z.boolean(), values: z.record(z.string(), z.string()) }).check(
    z.superRefine((form, ctx) => {
      for (const field of fields) {
        if (!isEditable(field)) continue;
        const required = alwaysActive || form.isActive || field.required;
        if (required && !form.values[field.name]?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["values", field.name],
            message: t("settings.providers.required", { label: field.label }),
            input: form.values[field.name],
          });
        }
      }
    }),
  );
}
