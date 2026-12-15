import type { TFunction } from "i18next";
import { z } from "zod/mini";

// Check the default language and thresholds even while another field is invalid, so every error shows at once.
const everyTime = { when: () => true };

// The same rules as the current app's Organisation settings.
export function organizationSchema(t: TFunction, { phoneEditable }: { phoneEditable: boolean }) {
  return z
    .object({
      name: z.string().check(z.trim(), z.minLength(1, t("settings.organization.errors.name"))),
      activeLanguageIds: z.array(z.string()).check(z.minLength(1, t("settings.organization.errors.languages"))),
      defaultLanguageId: z.string().check(z.minLength(1, t("settings.organization.errors.defaultLanguage"))),
      signaturePhrase: z.string().check(z.trim(), z.minLength(1, t("settings.organization.errors.signature"))),
      // Checked below, and only while it's editable: a read-only number isn't sent, and an org with none stored
      // would otherwise never be able to save.
      phone: z.string().check(z.trim()),
      sendWarningMail: z.boolean(),
      // Checked below, and only while warning emails are on: otherwise the fields are hidden and a bad stored
      // value would block Save with an error nobody can see.
      lowBalanceThreshold: z.string(),
      criticalBalanceThreshold: z.string(),
    })
    .check(
      z.superRefine((values, ctx) => {
        if (values.defaultLanguageId && !values.activeLanguageIds.includes(values.defaultLanguageId)) {
          ctx.addIssue({
            code: "custom",
            path: ["defaultLanguageId"],
            message: t("settings.organization.errors.defaultNotActive"),
            input: values.defaultLanguageId,
          });
        }
        if (phoneEditable) {
          const message =
            values.phone === ""
              ? t("settings.organization.errors.phone")
              : values.phone.length > 30
                ? t("settings.organization.errors.phoneLength", { max: 30 })
                : null;
          if (message) ctx.addIssue({ code: "custom", path: ["phone"], message, input: values.phone });
        }
        if (!values.sendWarningMail) return;
        for (const field of ["lowBalanceThreshold", "criticalBalanceThreshold"] as const) {
          const value = values[field].trim();
          const message =
            value === ""
              ? t(`settings.organization.errors.${field}`)
              : Number(value) < 0
                ? t("settings.organization.errors.negative")
                : null;
          if (message) ctx.addIssue({ code: "custom", path: [field], message, input: values[field] });
        }
      }, everyTime),
    );
}

export type OrganizationValues = z.input<ReturnType<typeof organizationSchema>>;
