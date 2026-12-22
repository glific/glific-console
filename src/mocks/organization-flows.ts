import { HttpResponse } from "msw";
import { glificApi } from "./api";

export const organizationFlowsSettings = {
  id: "1",
  newcontactFlowId: null as string | null,
  optinFlowId: "3" as string | null,
  regxFlow: null as { flowId: string; regx: string; regxOpt: string | null } | null,
  outOfOffice: {
    enabled: false,
    startTime: "00:00:00",
    endTime: "23:59:00",
    flowId: null as string | null,
    defaultFlowId: "1" as string | null,
    enabledDays: [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id, enabled: true })),
  },
};

export const publishedFlows = [
  { id: "1", name: "Women Survey" },
  { id: "2", name: "Registration" },
  { id: "3", name: "Copy of Consent_Optin flow" },
];

export function organizationFlowsData(organization: typeof organizationFlowsSettings) {
  return { data: { organization: { organization }, flows: publishedFlows } };
}

export const organizationFlowsHandlers = [
  glificApi.query("OrganizationFlows", () => HttpResponse.json(organizationFlowsData(organizationFlowsSettings))),
  glificApi.mutation("UpdateOrganizationFlows", () =>
    HttpResponse.json({ data: { updateOrganization: { organization: { id: "1" }, errors: null } } }),
  ),
];
