import { describe, expect, it } from "vitest";
import { bigQueryKeys, bigQuerySecrets, maytapiSecrets } from "@/mocks/providers";
import { credentialInput, formValues, providerFields } from "./provider-fields";

describe("provider fields", () => {
  it("orders by position, then label, and leaves hidden ones out", () => {
    expect(providerFields({}, maytapiSecrets).map((field) => field.providerLabel)).toEqual(["Product ID", "Token"]);
    const fields = providerFields(
      { url: { label: "URL", position: 1 }, worker: { label: "Worker", hide: true } },
      { key: { label: "API key", position: 2, is_required: true, view_only: true, default: "k" } },
    );
    expect(fields).toEqual([
      { name: "url", providerLabel: "URL", group: "keys", required: false, readOnly: false, defaultValue: "" },
      { name: "key", providerLabel: "API key", group: "secrets", required: true, readOnly: true, defaultValue: "k" },
    ]);
  });

  it("starts from the defaults until there is a credential", () => {
    const fields = providerFields({ url: { label: "URL", default: "https://x" } }, maytapiSecrets);
    expect(formValues(fields, null)).toEqual({
      isActive: false,
      values: { product_id: "", token: "", url: "https://x" },
    });
    expect(formValues(fields, { id: "1", isActive: true, values: { token: "t", url: "u" } }).values).toEqual({
      product_id: "",
      token: "t",
      url: "u",
    });
  });

  it("sends each field in its group and leaves out the empty ones", () => {
    const fields = providerFields({ url: { label: "URL" } }, maytapiSecrets);
    const input = credentialInput(fields, { isActive: true, values: { url: " u ", token: "t", product_id: "" } });
    expect(input).toEqual({
      isActive: true,
      keys: JSON.stringify({ url: "u" }),
      secrets: JSON.stringify({ token: "t" }),
    });
  });

  it("shows BigQuery's key as this app labels it and never shows a saved one again", () => {
    const fields = providerFields(bigQueryKeys, bigQuerySecrets, "bigquery");
    const key = fields.find((field) => field.name === "service_account");
    expect(key).toMatchObject({
      label: "providers.serviceAccount.label",
      multiline: true,
      json: true,
      writeOnly: true,
    });
    expect(fields.find((field) => field.name === "url")?.readOnly).toBe(true);
    const saved = { id: "4", isActive: true, values: { url: "https://scope", service_account: '{"a":1}' } };
    expect(formValues(fields, saved).values.service_account).toBe("");
  });

  it("keeps the saved key and the fixed url when the key is left blank, and sends a new key when given", () => {
    const fields = providerFields(bigQueryKeys, bigQuerySecrets, "bigquery");
    const saved = { id: "4", isActive: true, values: { url: "https://scope", service_account: '{"a":1}' } };
    const kept = credentialInput(fields, formValues(fields, saved), saved);
    expect(JSON.parse(kept.keys)).toEqual({ url: "https://scope" });
    expect(JSON.parse(kept.secrets)).toEqual({ service_account: '{"a":1}' });
    const replaced = credentialInput(
      fields,
      { isActive: true, values: { url: "", service_account: '{"b":2}' } },
      saved,
    );
    expect(JSON.parse(replaced.secrets)).toEqual({ service_account: '{"b":2}' });
    expect(JSON.parse(credentialInput(fields, { isActive: true, values: {} }, null).keys)).toEqual({
      url: "https://www.googleapis.com/auth/cloud-platform",
    });
  });
});
