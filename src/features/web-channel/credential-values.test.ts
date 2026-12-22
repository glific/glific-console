import { describe, expect, it } from "vitest";
import type { SavedCredential } from "./api";
import { credentialInput, formValues, signingSecretOf } from "./credential-values";

const secret = "s".repeat(40);
const saved: SavedCredential = {
  id: "7",
  isActive: true,
  keys: {
    display_name: "Protsahan",
    primary_color: "#119656",
    secondary_color: "#000000",
    jwt_signature_secret_1_name: "old",
  },
  secrets: {
    jwt_signature_secrets: [{ name: "Signing secret", secret }],
    jwt_signature_secret_1: "old",
    other: "kept",
  },
};

describe("web channel credential", () => {
  it("fills the form from the credential, then the provider's defaults", () => {
    const values = formValues(saved, { about_website: "www.example.org" });
    expect(values).toMatchObject({
      isActive: true,
      displayName: "Protsahan",
      primaryColor: "#119656",
      aboutWebsite: "www.example.org",
      signingSecret: secret,
    });
    expect(formValues(null, {}).isActive).toBe(false);
  });

  it("keeps keys this page doesn't edit and drops the legacy secret slots", () => {
    const input = credentialInput({ ...formValues(saved, {}), displayName: "Protsahan Trust" }, saved);
    const keys = JSON.parse(input.keys);
    const secrets = JSON.parse(input.secrets);
    expect(keys).toMatchObject({ display_name: "Protsahan Trust", secondary_color: "#000000" });
    expect(keys).not.toHaveProperty("jwt_signature_secret_1_name");
    expect(secrets).toEqual({ other: "kept", jwt_signature_secrets: [{ name: "Signing secret", secret }] });
  });

  it("never sends an empty secret list once a secret exists", () => {
    const off = credentialInput({ ...formValues(saved, {}), isActive: false, signingSecret: "" }, saved);
    expect(signingSecretOf(JSON.parse(off.secrets))).toBe(secret);
    const fresh = credentialInput({ ...formValues(null, {}), isActive: true }, null);
    expect(JSON.parse(fresh.secrets)).toEqual({ jwt_signature_secrets: [] });
  });

  it("sends a replacement secret only while the channel is on", () => {
    const replacement = "r".repeat(40);
    const on = credentialInput({ ...formValues(saved, {}), signingSecret: replacement }, saved);
    expect(signingSecretOf(JSON.parse(on.secrets))).toBe(replacement);
    const off = credentialInput({ ...formValues(saved, {}), isActive: false, signingSecret: replacement }, saved);
    expect(signingSecretOf(JSON.parse(off.secrets))).toBe(secret);
  });
});
