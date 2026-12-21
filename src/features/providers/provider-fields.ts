import { type JsonObject, parseJsonObject } from "@/lib/json-object";
import { type FieldPresentation, PRESENTATION } from "./provider-presentation";

export interface ProviderField extends FieldPresentation {
  name: string;
  /** The provider's own label, used unless this app gives one. */
  providerLabel: string;
  /** Keys are settings, secrets are credentials; the backend stores them apart. */
  group: "keys" | "secrets";
  required: boolean;
  /** Fixed by the provider: not shown, but sent with every save so it isn't lost. */
  readOnly: boolean;
  defaultValue: string;
}

export interface SavedProviderCredential {
  id: string;
  isActive: boolean;
  values: Record<string, unknown>;
}

const text = (value: unknown) => (typeof value === "string" || typeof value === "number" ? String(value) : "");

/**
 * The fields a provider declares, in the order the current app shows them: by `position` where the provider gives one
 * (or this app's order), then by label. Hidden ones are left out.
 */
export function providerFields(keys: JsonObject, secrets: JsonObject, shortcode = ""): ProviderField[] {
  const presentation = PRESENTATION[shortcode] ?? {};
  const fields = [
    ...Object.entries(keys).map(([name, spec]) => ({ name, spec: parseJsonObject(spec), group: "keys" as const })),
    ...Object.entries(secrets).map(([name, spec]) => ({
      name,
      spec: parseJsonObject(spec),
      group: "secrets" as const,
    })),
  ].filter(({ spec }) => spec.hide !== true);
  const position = (spec: JsonObject, order: number | undefined) =>
    typeof spec.position === "number" ? spec.position : (order ?? Number.POSITIVE_INFINITY);
  return fields
    .map(({ name, spec, group }) => ({
      ...presentation[name],
      name,
      group,
      providerLabel: text(spec.label).trim() || name,
      required: spec.is_required === true,
      readOnly: spec.view_only === true,
      defaultValue: text(spec.default),
      position: position(spec, presentation[name]?.order),
    }))
    .sort((a, b) => a.position - b.position || a.providerLabel.localeCompare(b.providerLabel))
    .map(({ position: _position, order: _order, ...field }) => field);
}

/** Whether the backend already holds a value for this field. */
export const hasSaved = (field: ProviderField, credential: SavedProviderCredential | null) =>
  Boolean(text(credential?.values[field.name]).trim());

export function formValues(
  fields: ProviderField[],
  credential: SavedProviderCredential | null,
): { isActive: boolean; values: Record<string, string> } {
  return {
    isActive: credential?.isActive ?? false,
    values: Object.fromEntries(
      fields.map((field) => {
        if (field.writeOnly) return [field.name, ""];
        return [field.name, credential ? text(credential.values[field.name]) : field.defaultValue];
      }),
    ),
  };
}

/**
 * As the current app sends it: each declared field in its group, leaving out the empty ones. The backend replaces
 * keys and secrets wholesale, so a fixed field and a write-only secret left blank go back as they were saved.
 */
export function credentialInput(
  fields: ProviderField[],
  form: { isActive: boolean; values: Record<string, string> },
  credential: SavedProviderCredential | null = null,
): { isActive: boolean; keys: string; secrets: string } {
  const sentValue = (field: ProviderField) => {
    const typed = form.values[field.name]?.trim() ?? "";
    if (typed) return typed;
    if (field.writeOnly || field.readOnly) return text(credential?.values[field.name]) || field.defaultValue;
    return "";
  };
  const group = (name: ProviderField["group"]) =>
    Object.fromEntries(
      fields
        .filter((field) => field.group === name)
        .flatMap((field) => {
          const value = sentValue(field);
          return value ? [[field.name, value]] : [];
        }),
    );
  return { isActive: form.isActive, keys: JSON.stringify(group("keys")), secrets: JSON.stringify(group("secrets")) };
}
