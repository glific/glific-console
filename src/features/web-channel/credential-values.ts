import type { JsonObject, SavedCredential } from "./api";
import { normalizeHex } from "./branding";
import type { WebChannelValues } from "./web-channel-schema";

// Form field → credential key, in the order a new credential saves them.
const FIELDS = {
  logoUrl: "logo_url",
  displayName: "display_name",
  primaryColor: "primary_color",
  aboutDescription: "about_description",
  aboutAddress: "about_address",
  aboutWebsite: "about_website",
  aboutEmail: "about_email",
  aboutHours: "about_hours",
} as const satisfies Partial<Record<keyof WebChannelValues, string>>;

const JWT_SECRETS = "jwt_signature_secrets";
// The backend names the one it generates this way, so a pasted secret matches it.
const SIGNING_SECRET_NAME = "Signing secret";
// Fixed slots an earlier version of the current app saved; the backend reads only the list now.
const LEGACY_JWT_KEYS = ["jwt_signature_secret_1_name", "jwt_signature_secret_2_name"];
const LEGACY_JWT_SECRETS = ["jwt_signature_secret_1", "jwt_signature_secret_2"];

const omit = (values: JsonObject, names: readonly string[]) =>
  Object.fromEntries(Object.entries(values).filter(([name]) => !names.includes(name)));

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Only the first entry counts: the backend signs and verifies with it alone. */
export function signingSecretOf(secrets: JsonObject): string {
  const entries = secrets[JWT_SECRETS];
  if (!Array.isArray(entries)) return "";
  return text((entries[0] as JsonObject | undefined)?.secret);
}

export function formValues(credential: SavedCredential | null, defaults: JsonObject): WebChannelValues {
  const keys = credential?.keys ?? {};
  const field = (key: string) => text(keys[key] ?? defaults[key]);
  return {
    isActive: credential?.isActive ?? false,
    logoUrl: field(FIELDS.logoUrl),
    displayName: field(FIELDS.displayName),
    // Normalised now as the field normalises on blur, so tabbing through it doesn't count as a change.
    primaryColor: normalizeHex(field(FIELDS.primaryColor)),
    aboutDescription: field(FIELDS.aboutDescription),
    aboutAddress: field(FIELDS.aboutAddress),
    aboutWebsite: field(FIELDS.aboutWebsite),
    aboutEmail: field(FIELDS.aboutEmail),
    aboutHours: field(FIELDS.aboutHours),
    signingSecret: signingSecretOf(credential?.secrets ?? {}),
  };
}

/**
 * The backend replaces keys and secrets wholesale, so a save merges the form over what the credential already holds
 * rather than dropping values this page doesn't show.
 */
export function credentialInput(values: WebChannelValues, saved: SavedCredential | null) {
  const savedSecret = signingSecretOf(saved?.secrets ?? {});
  // Never an empty list once a secret exists: the backend would generate a new one and sign every web user out. Edits
  // made before switching the channel off aren't on screen, so they aren't saved either.
  const secret = (values.isActive && values.signingSecret.trim()) || savedSecret;
  return {
    isActive: values.isActive,
    keys: JSON.stringify({
      ...omit(saved?.keys ?? {}, LEGACY_JWT_KEYS),
      ...Object.fromEntries(Object.entries(FIELDS).map(([field, key]) => [key, values[field as keyof typeof FIELDS]])),
    }),
    secrets: JSON.stringify({
      ...omit(saved?.secrets ?? {}, LEGACY_JWT_SECRETS),
      [JWT_SECRETS]: secret ? [{ name: SIGNING_SECRET_NAME, secret }] : [],
    }),
  };
}
