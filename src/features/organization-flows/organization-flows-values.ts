import type { OrganizationInput } from "@/graphql/generated/graphql";
import type { OrganizationFlows } from "./api";
import { ALL_DAY_END, ALL_DAY_START, type OrganizationFlowsValues } from "./organization-flows-schema";

/** Monday is 1 and Sunday 7, as the backend numbers them. */
export const DAYS = ["1", "2", "3", "4", "5", "6", "7"] as const;

// The backend keeps times as "HH:mm:ss"; the time field shows "HH:mm".
const toField = (time: string | null | undefined) => (time ? time.slice(0, 5) : "");
const toBackend = (time: string) => (time ? `${time}:00` : null);

export function formValues(organization: OrganizationFlows): OrganizationFlowsValues {
  const outOfOffice = organization.outOfOffice;
  const startTime = toField(outOfOffice?.startTime);
  const endTime = toField(outOfOffice?.endTime);
  const regxFlow = organization.regxFlow;
  return {
    defaultFlowEnabled: Boolean(outOfOffice?.enabled),
    defaultFlowId: outOfOffice?.defaultFlowId ?? null,
    enabledDays: (outOfOffice?.enabledDays ?? []).flatMap((day) =>
      day?.enabled && day.id != null ? [String(day.id)] : [],
    ),
    allDay: startTime === ALL_DAY_START && endTime === ALL_DAY_END,
    startTime,
    endTime,
    otherFlowId: outOfOffice?.flowId ?? null,
    newcontactEnabled: Boolean(organization.newcontactFlowId),
    newcontactFlowId: organization.newcontactFlowId ?? null,
    optinEnabled: Boolean(organization.optinFlowId),
    optinFlowId: organization.optinFlowId ?? null,
    regxEnabled: Boolean(regxFlow),
    regxFlowId: regxFlow?.flowId ?? null,
    regx: regxFlow?.regx ?? "",
    regxOpt: regxFlow?.regxOpt ?? "",
  };
}

/** What the current app sends: a flow that is switched off is cleared, and the default flow keeps its settings. */
export function organizationInput(values: OrganizationFlowsValues): OrganizationInput {
  const startTime = values.allDay ? ALL_DAY_START : values.startTime;
  const endTime = values.allDay ? ALL_DAY_END : values.endTime;
  return {
    outOfOffice: {
      enabled: values.defaultFlowEnabled,
      defaultFlowId: values.defaultFlowId,
      flowId: values.otherFlowId,
      enabledDays: DAYS.map((day) => ({ id: Number(day), enabled: values.enabledDays.includes(day) })),
      startTime: toBackend(startTime),
      endTime: toBackend(endTime),
    },
    newcontactFlowId: values.newcontactEnabled ? values.newcontactFlowId : null,
    optinFlowId: values.optinEnabled ? values.optinFlowId : null,
    regxFlow: values.regxEnabled
      ? { flowId: values.regxFlowId, regx: values.regx.trim(), regxOpt: values.regxOpt.trim() || null }
      : null,
  };
}
