import { HttpResponse } from "msw";
import { glificApi } from "./api";

export const settingsLanguages = [
  { id: "1", label: "English" },
  { id: "2", label: "Hindi" },
  { id: "3", label: "Marathi" },
  { id: "4", label: "Tamil" },
];

export const organizationSettings = {
  id: "1",
  name: "Glific",
  signaturePhrase: "glific-secret",
  contact: { phone: "917834811114" },
  defaultLanguage: { id: "1" },
  activeLanguages: [{ id: "1" }, { id: "2" }],
  setting: {
    lowBalanceThreshold: "10",
    criticalBalanceThreshold: "5",
    sendWarningMail: false,
    allowBotNumberUpdate: false,
  },
};

export const settingsProviders = [
  { id: "1", name: "Gupshup", shortcode: "gupshup" },
  { id: "2", name: "BigQuery", shortcode: "bigquery" },
  { id: "3", name: "Google Cloud Storage", shortcode: "google_cloud_storage" },
  { id: "4", name: "Web channel", shortcode: "web_channel" },
  { id: "5", name: "Google Sheet", shortcode: "google_sheets" },
  { id: "6", name: "Maytapi", shortcode: "maytapi" },
  { id: "7", name: "Google Slides", shortcode: "google_slides" },
  { id: "8", name: "Exotel", shortcode: "exotel" },
];

const serviceAccount = { type: "string", label: "Goth Credentials ", default: null, view_only: false };

/** Each provider's `keys` and `secrets` as the backend seeds them: JSON strings describing the fields. */
export const providerConfigs: Record<string, { keys: Record<string, unknown>; secrets: Record<string, unknown> }> = {
  gupshup: {
    keys: {
      url: { type: "string", label: "API End Point", default: "https://api.gupshup.io/sm/api/v1", view_only: true },
      bsp_limit: { type: "integer", label: "BSP Limit", default: 40, view_only: true },
    },
    secrets: {
      app_id: { type: "string", label: "App ID", default: "NA", view_only: false },
      api_key: { type: "string", label: "API Key", default: null, view_only: false },
      app_name: { type: "string", label: "App Name", default: null, view_only: false },
    },
  },
  bigquery: {
    keys: { url: { type: "string", label: "BigQuery Url", default: null, view_only: true } },
    secrets: { service_account: serviceAccount },
  },
  google_cloud_storage: {
    keys: {},
    secrets: {
      bucket: { type: "string", label: "Bucket", default: null, view_only: false },
      service_account: serviceAccount,
    },
  },
  google_sheets: { keys: {}, secrets: { service_account: serviceAccount } },
  maytapi: {
    keys: {},
    secrets: {
      token: { type: "string", label: "Token", default: null, view_only: false },
      product_id: { type: "string", label: "Product Id", default: null, view_only: false },
    },
  },
};

/** Saved credentials, by shortcode. Providers missing here have none yet. */
export const providerCredentials: Record<
  string,
  { id: string; isActive: boolean; keys: Record<string, unknown>; secrets: Record<string, unknown> }
> = {
  gupshup: {
    id: "1",
    isActive: true,
    keys: { url: "https://api.gupshup.io/sm/api/v1", bsp_limit: 40 },
    secrets: { app_name: "GlificApp", api_key: "gupshup-key", app_id: "NA" },
  },
  google_cloud_storage: {
    id: "3",
    isActive: true,
    keys: {},
    secrets: { bucket: "glific-media", service_account: '{"type": "service_account"}' },
  },
};

export const settingsHandlers = [
  glificApi.query("OrganizationSettings", () =>
    HttpResponse.json({ data: { organization: { organization: organizationSettings } } }),
  ),
  glificApi.query("SettingsLanguages", () => HttpResponse.json({ data: { languages: settingsLanguages } })),
  glificApi.query("QualityRating", () => HttpResponse.json({ data: { qualityRating: { currentLimit: "TIER_10K" } } })),
  glificApi.query("SettingsProviders", () => HttpResponse.json({ data: { providers: settingsProviders } })),
  glificApi.query("ProviderSettings", ({ variables }) => {
    const shortcode = (variables.filter as { shortcode?: string } | undefined)?.shortcode ?? "";
    const provider = settingsProviders.find((item) => item.shortcode === shortcode);
    const config = providerConfigs[shortcode] ?? { keys: {}, secrets: {} };
    return HttpResponse.json({
      data: {
        providers: provider
          ? [{ ...provider, keys: JSON.stringify(config.keys), secrets: JSON.stringify(config.secrets) }]
          : [],
      },
    });
  }),
  glificApi.query("ProviderCredential", ({ variables }) => {
    const saved = providerCredentials[String(variables.shortcode)];
    return HttpResponse.json({
      data: {
        credential: {
          credential: saved
            ? { ...saved, keys: JSON.stringify(saved.keys), secrets: JSON.stringify(saved.secrets) }
            : null,
        },
      },
    });
  }),
  glificApi.mutation("CreateCredential", () =>
    HttpResponse.json({ data: { createCredential: { credential: { id: "10" }, errors: null } } }),
  ),
  glificApi.mutation("UpdateCredential", ({ variables }) =>
    HttpResponse.json({ data: { updateCredential: { credential: { id: String(variables.id) }, errors: null } } }),
  ),
  glificApi.mutation("UpdateOrganizationSettings", () =>
    HttpResponse.json({ data: { updateOrganization: { organization: { id: "1" }, errors: null } } }),
  ),
];
