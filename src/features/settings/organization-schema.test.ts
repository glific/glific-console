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

const issues = (values: typeof valid, phoneEditable = false) =>
  safeParse(organizationSchema(i18next.t, { phoneEditable }), values).error?.issues.map((issue) =>
    issue.path.join("."),
  ) ?? [];

describe("organizationSchema", () => {
  it("accepts the saved settings", () => {
    expect(issues(valid)).toEqual([]);
  });

  it("reports a default language that isn't supported alongside other errors", () => {
    expect(issues({ ...valid, name: " ", activeLanguageIds: ["2"] })).toEqual(["name", "defaultLanguageId"]);
  });

  it("checks the phone number only while it's editable", () => {
    expect(issues({ ...valid, phone: "" })).toEqual([]);
    expect(issues({ ...valid, phone: " " }, true)).toEqual(["phone"]);
    expect(issues({ ...valid, phone: "9".repeat(31) }, true)).toEqual(["phone"]);
    expect(issues(valid, true)).toEqual([]);
  });

  it("needs non-negative thresholds when warning emails are on", () => {
    expect(issues({ ...valid, sendWarningMail: true })).toEqual(["lowBalanceThreshold", "criticalBalanceThreshold"]);
    expect(
      issues({ ...valid, sendWarningMail: true, lowBalanceThreshold: "-1", criticalBalanceThreshold: "5" }),
    ).toEqual(["lowBalanceThreshold"]);
  });

  it("ignores stored thresholds while warning emails are off and the fields are hidden", () => {
    expect(issues({ ...valid, lowBalanceThreshold: "-1", criticalBalanceThreshold: "-5" })).toEqual([]);
  });
});
