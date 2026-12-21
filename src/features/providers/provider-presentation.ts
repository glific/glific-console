type PresentationKey =
  | "providers.serviceAccount.label"
  | "providers.serviceAccount.hint"
  | "providers.gcs.bucket"
  | "providers.gcs.bucketHint"
  | "providers.exotel.phone"
  | "providers.exotel.phoneHint"
  | "providers.exotel.flows"
  | "providers.exotel.flowsHint"
  | "providers.exotel.direction"
  | "providers.exotel.directionHint";

/** How this app shows a provider's field where the provider's own declaration isn't enough. */
export interface FieldPresentation {
  /** Translation key that replaces the provider's label. */
  label?: PresentationKey;
  hint?: PresentationKey;
  /** Where the field goes when the provider gives no position; lower comes first. */
  order?: number;
  multiline?: boolean;
  /** Text that has to parse as JSON. */
  json?: boolean;
  placeholder?: string;
  /**
   * A secret that isn't shown again once saved: the field starts empty, the saved value is kept unless a new one is
   * typed, and it is required only while nothing is saved.
   */
  writeOnly?: boolean;
}

// A Google service account's JSON key file holds a private key.
const serviceAccount: FieldPresentation = {
  label: "providers.serviceAccount.label",
  hint: "providers.serviceAccount.hint",
  order: 1,
  multiline: true,
  json: true,
  placeholder: '{ "type": "service_account", "project_id": "…", … }',
  writeOnly: true,
};

export const PRESENTATION: Record<string, Record<string, FieldPresentation>> = {
  bigquery: { service_account: serviceAccount },
  google_sheets: { service_account: serviceAccount },
  google_slides: { service_account: serviceAccount },
  google_cloud_storage: {
    service_account: serviceAccount,
    bucket: { label: "providers.gcs.bucket", hint: "providers.gcs.bucketHint", order: 2 },
  },
  exotel: {
    phone: { label: "providers.exotel.phone", hint: "providers.exotel.phoneHint", order: 1 },
    flow_id: { label: "providers.exotel.flows", hint: "providers.exotel.flowsHint", order: 2 },
    direction: { label: "providers.exotel.direction", hint: "providers.exotel.directionHint", order: 3 },
  },
};
