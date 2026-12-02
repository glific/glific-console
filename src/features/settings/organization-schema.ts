import type { TFunction } from "i18next";
import { z } from "zod/mini";

const threshold = (t: TFunction) =>
  z
    .string()
    .check(z.refine((value) => value.trim() === "" || Number(value) >= 0, t("settings.organization.errors.negative")));

// Check the default language and thresholds even while another field is invalid, so every error shows at once.
const everyTime = { when: () => true };

// The same rules as the current app's Organisation settings.
export function organizationSchema(t: TFunction) {
  return z
    .object({
      name: z.string().check(z.trim(), z.minLength(1, t("settings.organization.errors.name"))),
      activeLanguageIds: z.array(z.string()).check(z.minLength(1, t("settings.organization.errors.languages"))),
      defaultLanguageId: z.string().check(z.minLength(1, t("settings.organization.errors.defaultLanguage"))),
      signaturePhrase: z.string().check(z.trim(), z.minLength(1, t("settings.organization.errors.signature"))),
      phone: z
        .string()
        .check(
          z.trim(),
          z.minLength(1, t("settings.organization.errors.phone")),
          z.maxLength(30, t("settings.organization.errors.phoneLength", { max: 30 })),
        ),
      sendWarningMail: z.boolean(),
      lowBalanceThreshold: threshold(t),
      criticalBalanceThreshold: threshold(t),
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
        if (!values.sendWarningMail) return;
        for (const field of ["lowBalanceThreshold", "criticalBalanceThreshold"] as const) {
          if (values[field].trim() === "") {
            ctx.addIssue({
              code: "custom",
              path: [field],
              message: t(`settings.organization.errors.${field}`),
              input: values[field],
            });
          }
        }
      }, everyTime),
    );
}

export type OrganizationValues = z.input<ReturnType<typeof organizationSchema>>;
