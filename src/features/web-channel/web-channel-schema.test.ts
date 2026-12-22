import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { safeParse } from "zod/mini";
import { isWebsite, type WebChannelValues, webChannelSchema } from "./web-channel-schema";

const valid: WebChannelValues = {
  isActive: true,
  logoUrl: "https://storage.example.org/logo.png",
  displayName: "Protsahan",
  primaryColor: "#119656",
  aboutDescription: "We help girls stay in school.",
  aboutWebsite: "protsahan.org",
  aboutAddress: "",
  aboutEmail: "",
  aboutHours: "",
  signingSecret: "",
};

const issues = (values: WebChannelValues, savedSecret = "") =>
  safeParse(webChannelSchema(i18next.t, { savedSecret }), values).error?.issues.map((issue) => issue.path.join(".")) ??
  [];

describe("webChannelSchema", () => {
  it("accepts a complete channel", () => {
    expect(issues(valid)).toEqual([]);
  });

  it("checks nothing below the switch while the channel is off", () => {
    expect(issues({ ...valid, isActive: false, displayName: "", primaryColor: "#FFFFFF", signingSecret: "x" })).toEqual(
      [],
    );
  });

  it("reports every missing or invalid field at once", () => {
    expect(
      issues({
        ...valid,
        logoUrl: "",
        displayName: "",
        primaryColor: "#F8F8F8",
        aboutDescription: "",
        aboutWebsite: "not a site",
        aboutEmail: "nope",
      }),
    ).toEqual(["logoUrl", "displayName", "primaryColor", "aboutDescription", "aboutWebsite", "aboutEmail"]);
    expect(issues({ ...valid, primaryColor: "green" })).toEqual(["primaryColor"]);
  });

  it("keeps a saved secret and needs 32 characters for a new one", () => {
    expect(issues({ ...valid, signingSecret: "" }, "s".repeat(40))).toEqual(["signingSecret"]);
    expect(issues({ ...valid, signingSecret: "short" })).toEqual(["signingSecret"]);
    expect(issues({ ...valid, signingSecret: "n".repeat(32) }, "s".repeat(40))).toEqual([]);
  });

  it("takes a bare domain as a website", () => {
    expect(isWebsite("example.org")).toBe(true);
    expect(isWebsite("https://www.example.org/about")).toBe(true);
    expect(isWebsite("localhost")).toBe(false);
  });
});
