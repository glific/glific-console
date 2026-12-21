import { HttpResponse } from "msw";
import { glificApi } from "./api";

export const gupshupProviderKeys = {
  worker: {
    view_only: true,
    type: "string",
    label: "Outbound Message Worker",
    hide: true,
    default: "Glific.Providers.Gupshup.Worker",
  },
  handler: {
    view_only: true,
    type: "string",
    label: "Inbound Message Handler",
    hide: true,
    default: "Glific.Providers.Gupshup.Message",
  },
  bsp_limit: { view_only: true, type: "integer", label: "BSP limit", hide: true, default: 40 },
};

export const gupshupCredential = {
  id: "1",
  isActive: true,
  keys: JSON.stringify({
    worker: "Glific.Providers.Gupshup.Worker",
    handler: "Glific.Providers.Gupshup.Message",
    bsp_limit: 40,
  }),
  secrets: JSON.stringify({
    app_name: "ProtsahanBot",
    api_key: "sk_0123456789abcdef",
    app_id: "a32d48cf-ba15-4225",
    app_token: "token",
  }),
};

export function gupshupData(credential: typeof gupshupCredential | null) {
  return {
    data: {
      providers: [{ id: "1", name: "Gupshup", keys: JSON.stringify(gupshupProviderKeys) }],
      credential: { credential },
    },
  };
}

export const gupshupHandlers = [
  glificApi.query("Gupshup", () => HttpResponse.json(gupshupData(gupshupCredential))),
  glificApi.mutation("UpdateGupshupCredential", ({ variables }) =>
    HttpResponse.json({
      data: { updateCredential: { credential: { id: (variables as { id: string }).id }, errors: null } },
    }),
  ),
  glificApi.mutation("CreateGupshupCredential", () =>
    HttpResponse.json({ data: { createCredential: { credential: { id: "2" }, errors: null } } }),
  ),
];
