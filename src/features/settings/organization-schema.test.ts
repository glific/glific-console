import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { safeParse } from "zod/mini";
import { organizationSchema } from "./organization-schema";

const valid = {
  name: "Glific",
  activeLanguageIds: ["1", "2"],
  defaultLanguageId: "1",
  signaturePhrase: "secret",
  phone: "917834811114",
  sendWarningMail: false,
  lowBalanceThreshold: "",
  criticalBalanceThreshold: "",
};

const issues = (values: typeof valid) =>
  safeParse(organizationSchema(i18next.t), values).error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("organizationSchema", () => {
  it("accepts the saved settings", () => {
    expect(issues(valid)).toEqual([]);
  });

  it("reports a default language that isn't supported alongside other errors", () => {
    expect(issues({ ...valid, name: " ", activeLanguageIds: ["2"] })).toEqual(["name", "defaultLanguageId"]);
  });

  it("needs thresholds only when warning emails are on, and never negative ones", () => {
    expect(issues({ ...valid, sendWarningMail: true })).toEqual(["lowBalanceThreshold", "criticalBalanceThreshold"]);
    expect(issues({ ...valid, lowBalanceThreshold: "-1" })).toEqual(["lowBalanceThreshold"]);
  });
});
