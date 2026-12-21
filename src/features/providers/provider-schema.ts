import type { TFunction } from "i18next";
import { z } from "zod/mini";
import type { ProviderField, SavedProviderCredential } from "./provider-fields";
import { hasSaved } from "./provider-fields";

export const fieldLabel = (t: TFunction, field: ProviderField) => (field.label ? t(field.label) : field.providerLabel);

const isJson = (value: string) => {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
};

/**
 * The current app's rule: an active provider needs every field, an inactive one only those it marks required. A fixed
 * field always has its value, and a write-only secret that is already saved is kept when left blank.
 */
export function providerSchema(t: TFunction, fields: ProviderField[], credential: SavedProviderCredential | null) {
  return z.object({ isActive: z.boolean(), values: z.record(z.string(), z.string()) }).check(
    z.superRefine(
      (form, ctx) => {
        for (const field of fields) {
          if (field.readOnly) continue;
          const value = form.values[field.name]?.trim() ?? "";
          const fail = (message: string) =>
            ctx.addIssue({ code: "custom", path: ["values", field.name], message, input: value });
          const kept = field.writeOnly && hasSaved(field, credential);
          if (!value && !kept && (form.isActive || field.required)) {
            fail(t("providers.required", { label: fieldLabel(t, field) }));
          } else if (value && field.json && !isJson(value)) {
            fail(t("providers.invalidJson"));
          }
        }
      },
      { when: () => true },
    ),
  );
}

export type ProviderValues = z.input<ReturnType<typeof providerSchema>>;
