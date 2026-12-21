import type { TFunction } from "i18next";
import { z } from "zod/mini";

export const ALL_DAY_START = "00:00";
export const ALL_DAY_END = "23:59";

// Check everything even while another field is invalid, so every error shows at once.
const everyTime = { when: () => true };

/** The current app's rules: a part is checked only while its checkbox is on, since its fields are disabled otherwise. */
export function organizationFlowsSchema(t: TFunction) {
  return z
    .object({
      defaultFlowEnabled: z.boolean(),
      defaultFlowId: z.nullable(z.string()),
      enabledDays: z.array(z.string()),
      allDay: z.boolean(),
      startTime: z.string(),
      endTime: z.string(),
      otherFlowId: z.nullable(z.string()),
      newcontactEnabled: z.boolean(),
      newcontactFlowId: z.nullable(z.string()),
      optinEnabled: z.boolean(),
      optinFlowId: z.nullable(z.string()),
      regxEnabled: z.boolean(),
      regxFlowId: z.nullable(z.string()),
      regx: z.string(),
      regxOpt: z.string(),
    })
    .check(
      z.superRefine((values, ctx) => {
        const fail = (path: keyof typeof values, message: string) =>
          ctx.addIssue({ code: "custom", path: [path], message, input: values[path] });

        if (values.defaultFlowEnabled) {
          if (!values.defaultFlowId) fail("defaultFlowId", t("organizationFlows.errors.defaultFlow"));
          if (values.enabledDays.length === 0) fail("enabledDays", t("organizationFlows.errors.days"));
          if (!values.allDay) {
            if (!values.startTime) fail("startTime", t("organizationFlows.errors.time"));
            if (!values.endTime) fail("endTime", t("organizationFlows.errors.time"));
            else if (values.endTime === "00:00") fail("endTime", t("organizationFlows.errors.midnight"));
          }
        }
        if (values.newcontactEnabled && !values.newcontactFlowId) {
          fail("newcontactFlowId", t("organizationFlows.errors.newcontactFlow"));
        }
        if (values.optinEnabled && !values.optinFlowId) fail("optinFlowId", t("organizationFlows.errors.optinFlow"));
        if (values.regxEnabled) {
          if (!values.regxFlowId) fail("regxFlowId", t("organizationFlows.errors.regxFlow"));
          if (!values.regx.trim()) fail("regx", t("organizationFlows.errors.regx"));
        }
      }, everyTime),
    );
}

export type OrganizationFlowsValues = z.input<ReturnType<typeof organizationFlowsSchema>>;
