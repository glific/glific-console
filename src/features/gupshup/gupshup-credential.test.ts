import { describe, expect, it } from "vitest";
import type { GupshupCredential } from "./api";
import { credentialInput, formValues, isLocked } from "./gupshup-credential";

const credential = (secrets: Record<string, unknown>): GupshupCredential => ({
  id: "1",
  isActive: true,
  keys: { worker: "Worker", bsp_limit: 40 },
  secrets,
});

describe("Gupshup credential", () => {
  it("reads the backend's NA as not set yet", () => {
    expect(formValues(credential({ app_name: "Bot", api_key: "NA", app_id: "NA" }))).toEqual({
      appName: "Bot",
      apiKey: "",
      appId: "",
    });
    expect(formValues(null)).toEqual({ appName: "", apiKey: "", appId: "" });
  });

  it("locks only once all three are set", () => {
    expect(isLocked(credential({ app_name: "Bot", api_key: "key", app_id: "id" }))).toBe(true);
    expect(isLocked(credential({ app_name: "Bot", api_key: "key", app_id: "NA" }))).toBe(false);
    expect(isLocked(credential({ app_name: "Bot", api_key: " ", app_id: "id" }))).toBe(false);
    expect(isLocked(null)).toBe(false);
  });

  it("keeps the stored keys and secrets, trims the new values and turns the credential on", () => {
    const saved = { ...credential({ app_name: "NA", api_key: "NA", app_id: "NA", app_token: "t" }), isActive: false };
    const input = credentialInput({ appName: " Bot ", apiKey: "key", appId: "id" }, saved, { worker: "Default" });
    expect(input.isActive).toBe(true);
    expect(JSON.parse(input.keys)).toEqual({ worker: "Worker", bsp_limit: 40 });
    expect(JSON.parse(input.secrets)).toEqual({ app_name: "Bot", api_key: "key", app_id: "id", app_token: "t" });
  });

  it("starts a new credential from the provider's defaults", () => {
    const input = credentialInput({ appName: "Bot", apiKey: "key", appId: "id" }, null, { worker: "Default" });
    expect(JSON.parse(input.keys)).toEqual({ worker: "Default" });
  });
});
