import { HttpResponse } from "msw";
import { glificApi } from "./api";

export const maytapiSecrets = {
  token: { view_only: false, type: "string", label: "Token", is_required: true, default: null },
  product_id: { view_only: false, type: "string", label: "Product ID", default: null },
};

export const bigQueryKeys = {
  url: {
    view_only: true,
    type: "string",
    label: "BigQuery Url",
    default: "https://www.googleapis.com/auth/cloud-platform",
  },
};

export const bigQuerySecrets = {
  service_account: { view_only: false, type: "string", label: "Goth Credentials ", default: null },
};

export const bigQueryCredential = {
  id: "4",
  isActive: true,
  keys: JSON.stringify({ url: "https://www.googleapis.com/auth/cloud-platform" }),
  secrets: JSON.stringify({ service_account: JSON.stringify({ type: "service_account", project_id: "protsahan" }) }),
};

export type ProviderCredential = { id: string; isActive: boolean; keys: string; secrets: string } | null;

export function providerData(credential: ProviderCredential) {
  return {
    data: {
      providers: [{ id: "11", name: "Maytapi", keys: "{}", secrets: JSON.stringify(maytapiSecrets) }],
      credential: { credential },
    },
  };
}

export const googleServiceAccountSecrets = {
  service_account: { view_only: false, type: "string", label: "Goth Credentials", default: null },
};

const googleProviders: Record<string, string> = { google_sheets: "Google sheet", google_slides: "Google Slides" };

export function googleData(shortcode: "google_sheets" | "google_slides", credential: ProviderCredential) {
  return {
    data: {
      providers: [
        {
          id: shortcode,
          name: googleProviders[shortcode],
          keys: "{}",
          secrets: JSON.stringify(googleServiceAccountSecrets),
        },
      ],
      credential: { credential },
    },
  };
}

export const gcsSecrets = {
  service_account: { view_only: false, type: "string", label: "Goth Credentials ", default: null },
  bucket: { view_only: false, type: "string", label: "Bucket", default: null },
};

export const exotelKeys = {
  flow_id: { view_only: false, type: "string", label: "Glific flow id's to trigger (comma separated)", default: null },
  direction: {
    view_only: false,
    type: "string",
    label: "Is this an incoming or outbound-dial call",
    default: "incoming",
  },
};

export const exotelSecrets = {
  phone: { view_only: false, type: "string", label: "Exotel phone numbers (comma separated)", default: null },
};

export function anyProviderData(
  provider: { name: string; keys: object; secrets: object },
  credential: ProviderCredential,
) {
  return {
    data: {
      providers: [
        {
          id: provider.name,
          name: provider.name,
          keys: JSON.stringify(provider.keys),
          secrets: JSON.stringify(provider.secrets),
        },
      ],
      credential: { credential },
    },
  };
}

export const gcsData = (credential: ProviderCredential) =>
  anyProviderData({ name: "Google Cloud Storage", keys: {}, secrets: gcsSecrets }, credential);

export const exotelData = (credential: ProviderCredential) =>
  anyProviderData({ name: "Exotel", keys: exotelKeys, secrets: exotelSecrets }, credential);

export function bigQueryData(credential: ProviderCredential) {
  return {
    data: {
      providers: [
        { id: "4", name: "BigQuery", keys: JSON.stringify(bigQueryKeys), secrets: JSON.stringify(bigQuerySecrets) },
      ],
      credential: { credential },
    },
  };
}

export const providerHandlers = [
  glificApi.query("IntegrationSettings", ({ variables }) => {
    const { shortcode } = variables as { shortcode: string };
    if (shortcode === "bigquery") return HttpResponse.json(bigQueryData(bigQueryCredential));
    if (shortcode === "google_cloud_storage") {
      return HttpResponse.json(
        gcsData({
          id: "6",
          isActive: true,
          keys: "{}",
          secrets: JSON.stringify({ service_account: "{}", bucket: "protsahan-media" }),
        }),
      );
    }
    if (shortcode === "exotel") return HttpResponse.json(exotelData(null));
    if (shortcode === "google_sheets" || shortcode === "google_slides") {
      return HttpResponse.json(googleData(shortcode, null));
    }
    return HttpResponse.json(providerData(null));
  }),
  glificApi.mutation("UpdateIntegrationCredential", ({ variables }) =>
    HttpResponse.json({
      data: { updateCredential: { credential: { id: (variables as { id: string }).id }, errors: null } },
    }),
  ),
  glificApi.mutation("CreateIntegrationCredential", () =>
    HttpResponse.json({ data: { createCredential: { credential: { id: "12" }, errors: null } } }),
  ),
];
