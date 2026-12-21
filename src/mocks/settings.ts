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
  { id: "11", name: "Maytapi", shortcode: "maytapi" },
  { id: "12", name: "Google sheet", shortcode: "google_sheets" },
  { id: "13", name: "Google Slides", shortcode: "google_slides" },
  { id: "14", name: "Exotel", shortcode: "exotel" },
];

export const settingsHandlers = [
  glificApi.query("OrganizationSettings", () =>
    HttpResponse.json({ data: { organization: { organization: organizationSettings } } }),
  ),
  glificApi.query("SettingsLanguages", () => HttpResponse.json({ data: { languages: settingsLanguages } })),
  glificApi.query("QualityRating", () => HttpResponse.json({ data: { qualityRating: { currentLimit: "TIER_10K" } } })),
  glificApi.query("SettingsProviders", () => HttpResponse.json({ data: { providers: settingsProviders } })),
  glificApi.mutation("UpdateOrganizationSettings", () =>
    HttpResponse.json({ data: { updateOrganization: { organization: { id: "1" }, errors: null } } }),
  ),
];
