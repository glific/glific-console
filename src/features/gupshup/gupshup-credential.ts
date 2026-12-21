import type { JsonObject } from "@/lib/json-object";
import type { GupshupCredential } from "./api";
import type { GupshupValues } from "./gupshup-schema";

/** The backend stores "NA" for a value that has not been given yet. */
const PLACEHOLDER = "NA";

const text = (value: unknown) => (typeof value === "string" && value !== PLACEHOLDER ? value : "");

export function formValues(credential: GupshupCredential | null): GupshupValues {
  const secrets = credential?.secrets ?? {};
  return { appName: text(secrets.app_name), apiKey: text(secrets.api_key), appId: text(secrets.app_id) };
}

/** Once all three are set, Gupshup is connected and only Glific support can change them, as in the current app. */
export function isLocked(credential: GupshupCredential | null): boolean {
  const { appName, apiKey, appId } = formValues(credential);
  return Boolean(appName.trim() && apiKey.trim() && appId.trim());
}

/**
 * The backend replaces keys and secrets wholesale, so both start from what is stored: a save keeps the worker and
 * handler keys and anything else the form doesn't show. The backend switches the number to Gupshup only while the
 * credential is active, so a save always turns it on.
 */
export function credentialInput(
  values: GupshupValues,
  saved: GupshupCredential | null,
  defaultKeys: JsonObject,
): { isActive: boolean; keys: string; secrets: string } {
  return {
    isActive: true,
    keys: JSON.stringify({ ...defaultKeys, ...saved?.keys }),
    secrets: JSON.stringify({
      ...saved?.secrets,
      app_name: values.appName.trim(),
      api_key: values.apiKey.trim(),
      app_id: values.appId.trim(),
    }),
  };
}
